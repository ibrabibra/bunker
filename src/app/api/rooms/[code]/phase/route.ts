import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { extractSessionToken, loadRoomAndPlayers } from '@/lib/game/roomLookup';
import {
  createLogEntry,
  finalizeVoting,
  processBotsVoting,
  VOTING_DURATION_SEC,
} from '@/lib/game/engine';

export async function POST(
  req: NextRequest,
  context: { params: { code: string } }
) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      action?: 'start_voting' | 'finish_voting';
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
        { error: 'Только хост может переключать фазу досрочно.' },
        { status: 403 }
      );
    }

    if (body.action === 'start_voting' && room.status === 'discussion') {
      const votingEndsAt = new Date(
        Date.now() + VOTING_DURATION_SEC * 1000
      ).toISOString();
      const logs = [
        ...(room.game_log ?? []),
        createLogEntry(
          room.round,
          `Хост завершил дебаты досрочно. Начинается голосование (${VOTING_DURATION_SEC} сек).`,
          'vote'
        ),
      ];

      await admin
        .from('rooms')
        .update({
          status: 'voting',
          phase_ends_at: votingEndsAt,
          game_log: logs,
        })
        .eq('id', room.id);

      await processBotsVoting(admin, players);
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'finish_voting' && room.status === 'voting') {
      await processBotsVoting(admin, players);
      await finalizeVoting(admin, room, players);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { error: 'Недопустимое действие для текущей фазы.' },
      { status: 400 }
    );
  } catch (err) {
    console.error('POST /api/rooms/[code]/phase error:', err);
    return NextResponse.json(
      { error: 'Ошибка переключения фазы.' },
      { status: 500 }
    );
  }
}
