import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { extractSessionToken, loadRoomAndPlayers } from '@/lib/game/roomLookup';
import { checkAndAdvanceTimers } from '@/lib/game/engine';
import { sanitizeRoomState } from '@/lib/game/sanitize';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: { code: string } }
) {
  try {
    const admin = createAdminClient();
    const loaded = await loadRoomAndPlayers(admin, context.params.code);

    if (!loaded) {
      return NextResponse.json(
        { error: 'Комната не найдена.' },
        { status: 404 }
      );
    }

    const advanced = await checkAndAdvanceTimers(
      admin,
      loaded.room,
      loaded.players
    );

    const fresh = advanced
      ? await loadRoomAndPlayers(admin, context.params.code)
      : loaded;

    if (!fresh) {
      return NextResponse.json(
        { error: 'Комната не найдена.' },
        { status: 404 }
      );
    }

    const token = extractSessionToken(req);
    const requester = token
      ? fresh.players.find((p) => p.session_token === token) ?? null
      : null;

    const sanitized = sanitizeRoomState(
      fresh.room,
      fresh.players,
      requester?.id ?? null
    );

    return NextResponse.json(sanitized, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (err) {
    console.error('GET /api/rooms/[code] error:', err);
    return NextResponse.json(
      { error: 'Ошибка загрузки состояния комнаты.' },
      { status: 500 }
    );
  }
}
