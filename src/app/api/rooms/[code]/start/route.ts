import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { extractSessionToken, loadRoomAndPlayers } from '@/lib/game/roomLookup';
import {
  dealPlayerCards,
  pickRandomCatastrophe,
  shuffleArray,
} from '@/data/gameData';
import { advanceRevealTurnOrPhase, createLogEntry } from '@/lib/game/engine';

export async function POST(
  req: NextRequest,
  context: { params: { code: string } }
) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      sessionToken?: string;
    };

    const admin = createAdminClient();
    const loaded = await loadRoomAndPlayers(admin, context.params.code);
    if (!loaded) {
      return NextResponse.json({ error: 'Комната не найдена.' }, { status: 404 });
    }

    const { room, players } = loaded;
    const token = extractSessionToken(req, body.sessionToken);
    const requester = players.find((p) => p.session_token === token);

    if (!requester || !requester.is_host) {
      return NextResponse.json(
        { error: 'Только хост может начать игру.' },
        { status: 403 }
      );
    }

    if (room.status !== 'lobby') {
      return NextResponse.json(
        { error: 'Игра уже запущена.' },
        { status: 400 }
      );
    }

    if (players.length < 4) {
      return NextResponse.json(
        { error: 'Для старта игры необходимо минимум 4 игрока.' },
        { status: 400 }
      );
    }

    const catastrophe = pickRandomCatastrophe();
    const bunkerCapacity = Math.max(1, Math.floor(players.length / 2));
    const dealtCards = dealPlayerCards(players.length);

    for (let i = 0; i < players.length; i += 1) {
      const p = players[i];
      p.cards = dealtCards[i];
      p.is_alive = true;
      p.has_revealed_this_round = false;
      p.voted_for_player_id = null;

      await admin
        .from('players')
        .update({
          cards: dealtCards[i],
          is_alive: true,
          has_revealed_this_round: false,
          voted_for_player_id: null,
        })
        .eq('id', p.id);
    }

    const revealOrder = shuffleArray(players.map((p) => p.id));
    const logs = [
      ...(room.game_log ?? []),
      createLogEntry(
        1,
        `Катастрофа: «${catastrophe.title}». Мест в бункере: ${bunkerCapacity}. Раунд 1: каждый обязан открыть Профессию!`,
        'system'
      ),
    ];

    const updatedRoom = {
      ...room,
      status: 'reveal' as const,
      round: 1,
      bunker_capacity: bunkerCapacity,
      catastrophe,
      reveal_order: revealOrder,
      phase_ends_at: null,
      game_log: logs,
      final_summary: null,
    };

    await admin
      .from('rooms')
      .update({
        status: 'reveal',
        round: 1,
        bunker_capacity: bunkerCapacity,
        catastrophe,
        reveal_order: revealOrder,
        phase_ends_at: null,
        game_log: logs,
        final_summary: null,
      })
      .eq('id', room.id);

    await advanceRevealTurnOrPhase(admin, updatedRoom, players);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('POST /api/rooms/[code]/start error:', err);
    return NextResponse.json(
      { error: 'Ошибка запуска игры.' },
      { status: 500 }
    );
  }
}
