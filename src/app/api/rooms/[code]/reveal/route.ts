import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { extractSessionToken, loadRoomAndPlayers } from '@/lib/game/roomLookup';
import {
  advanceRevealTurnOrPhase,
  createLogEntry,
  TRAIT_LABELS,
} from '@/lib/game/engine';
import type { PlayerCards, TraitKey } from '@/types/game';

export async function POST(
  req: NextRequest,
  context: { params: { code: string } }
) {
  try {
    const body = (await req.json()) as {
      traitKey?: TraitKey;
      sessionToken?: string;
    };

    const traitKey = body.traitKey;
    if (!traitKey || !(traitKey in TRAIT_LABELS)) {
      return NextResponse.json(
        { error: 'Укажите корректную характеристику для вскрытия.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const loaded = await loadRoomAndPlayers(admin, context.params.code);
    if (!loaded) {
      return NextResponse.json({ error: 'Комната не найдена.' }, { status: 404 });
    }

    const { room, players } = loaded;
    const token = extractSessionToken(req, body.sessionToken);
    const player = players.find((p) => p.session_token === token);

    if (!player) {
      return NextResponse.json(
        { error: 'Сессия игрока не найдена.' },
        { status: 401 }
      );
    }

    if (room.status !== 'reveal') {
      return NextResponse.json(
        { error: 'Сейчас не фаза вскрытия карт.' },
        { status: 400 }
      );
    }

    if (!player.is_alive) {
      return NextResponse.json(
        { error: 'Изгнанные игроки не могут открывать карты.' },
        { status: 403 }
      );
    }

    if (room.current_turn_player_id !== player.id) {
      return NextResponse.json(
        { error: 'Сейчас ход другого игрока.' },
        { status: 403 }
      );
    }

    if (player.has_revealed_this_round) {
      return NextResponse.json(
        { error: 'Вы уже открыли карту в этом раунде.' },
        { status: 400 }
      );
    }

    if (room.round === 1 && traitKey !== 'profession') {
      return NextResponse.json(
        { error: 'В 1-м раунде все игроки обязаны открыть Профессию.' },
        { status: 400 }
      );
    }

    const cards = { ...(player.cards as PlayerCards) };
    const card = cards[traitKey];
    if (!card) {
      return NextResponse.json(
        { error: 'Карта не найдена.' },
        { status: 400 }
      );
    }

    if (card.isRevealed) {
      return NextResponse.json(
        { error: 'Эта характеристика уже открыта.' },
        { status: 400 }
      );
    }

    cards[traitKey] = {
      ...card,
      isRevealed: true,
    };

    await admin
      .from('players')
      .update({
        cards,
        has_revealed_this_round: true,
      })
      .eq('id', player.id);

    player.cards = cards;
    player.has_revealed_this_round = true;

    const logs = [
      ...(room.game_log ?? []),
      createLogEntry(
        room.round,
        `${player.name} открыл(а) «${TRAIT_LABELS[traitKey]}»: ${card.value}`,
        'reveal'
      ),
    ];

    const updatedRoom = { ...room, game_log: logs };
    await admin.from('rooms').update({ game_log: logs }).eq('id', room.id);

    await advanceRevealTurnOrPhase(admin, updatedRoom, players);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('POST /api/rooms/[code]/reveal error:', err);
    return NextResponse.json(
      { error: 'Ошибка вскрытия карты.' },
      { status: 500 }
    );
  }
}
