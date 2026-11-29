import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { extractSessionToken, loadRoomAndPlayers } from '@/lib/game/roomLookup';
import { finalizeVoting, processBotsVoting } from '@/lib/game/engine';

export async function POST(
  req: NextRequest,
  context: { params: { code: string } }
) {
  try {
    const body = (await req.json()) as {
      targetPlayerId?: string;
      sessionToken?: string;
    };

    const admin = createAdminClient();
    const loaded = await loadRoomAndPlayers(admin, context.params.code);
    if (!loaded) {
      return NextResponse.json({ error: 'Комната не найдена.' }, { status: 404 });
    }

    const { room, players } = loaded;
    const token = extractSessionToken(req, body.sessionToken);
    const voter = players.find((p) => p.session_token === token);

    if (!voter) {
      return NextResponse.json(
        { error: 'Сессия игрока не найдена.' },
        { status: 401 }
      );
    }

    if (room.status !== 'voting') {
      return NextResponse.json(
        { error: 'Сейчас не фаза голосования.' },
        { status: 400 }
      );
    }

    if (!voter.is_alive) {
      return NextResponse.json(
        { error: 'Наблюдатели не могут голосовать.' },
        { status: 403 }
      );
    }

    const target = players.find(
      (p) => p.id === body.targetPlayerId && p.is_alive
    );
    if (!target) {
      return NextResponse.json(
        { error: 'Выбранный кандидат не найден или уже изгнан.' },
        { status: 400 }
      );
    }

    if (target.id === voter.id) {
      return NextResponse.json(
        { error: 'Нельзя голосовать против самого себя.' },
        { status: 400 }
      );
    }

    await admin
      .from('players')
      .update({ voted_for_player_id: target.id })
      .eq('id', voter.id);
    voter.voted_for_player_id = target.id;

    // Боты тоже голосуют
    await processBotsVoting(admin, players);

    // Если все живые игроки проголосовали — подводим итоги немедленно
    const alivePlayers = players.filter((p) => p.is_alive);
    const allVoted = alivePlayers.every((p) => Boolean(p.voted_for_player_id));

    if (allVoted) {
      await finalizeVoting(admin, room, players);
    }

    return NextResponse.json({ ok: true, finalized: allVoted });
  } catch (err) {
    console.error('POST /api/rooms/[code]/vote error:', err);
    return NextResponse.json(
      { error: 'Ошибка при голосовании.' },
      { status: 500 }
    );
  }
}
