import { NextRequest, NextResponse } from 'next/server';
import { AccessToken } from 'livekit-server-sdk';
import { createAdminClient } from '@/lib/supabase/server';
import { extractSessionToken, loadRoomAndPlayers } from '@/lib/game/roomLookup';

async function generateTokenResponse(
  roomId: string,
  username: string,
  sessionToken: string | null
) {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;

  if (!apiKey || !apiSecret) {
    return NextResponse.json(
      {
        error:
          'LiveKit не настроен на сервере (отсутствуют LIVEKIT_API_KEY или LIVEKIT_API_SECRET).',
      },
      { status: 503 }
    );
  }

  let canPublish = true;

  // Проверяем статус игрока в БД для Audio Permissions:
  // Выбывшие игроки (isAlive: false) переводятся в режим наблюдателей (canPublish: false).
  if (roomId) {
    try {
      const admin = createAdminClient();
      const loaded = await loadRoomAndPlayers(admin, roomId);
      if (loaded) {
        const player = sessionToken
          ? loaded.players.find((p) => p.session_token === sessionToken)
          : loaded.players.find(
              (p) => p.name.toLowerCase() === username.toLowerCase()
            );

        if (player && !player.is_alive) {
          canPublish = false;
        }
      }
    } catch {
      // Если БД временно недоступна при проверке — не роняем генерацию токена
    }
  }

  const identity = `${username}-${sessionToken ? sessionToken.slice(0, 6) : 'guest'}`;

  const token = new AccessToken(apiKey, apiSecret, {
    identity,
    name: username,
    ttl: '4h',
  });

  token.addGrant({
    roomJoin: true,
    room: `bunker-${roomId.toUpperCase()}`,
    canPublish,
    canSubscribe: true,
    canPublishData: true,
  });

  const jwt = await token.toJwt();

  return NextResponse.json({
    token: jwt,
    canPublish,
    room: `bunker-${roomId.toUpperCase()}`,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      roomId?: string;
      username?: string;
      sessionToken?: string;
    };

    const roomId = body.roomId?.trim();
    const username = body.username?.trim();

    if (!roomId || !username) {
      return NextResponse.json(
        { error: 'Требуются параметры roomId и username.' },
        { status: 400 }
      );
    }

    const token = extractSessionToken(req, body.sessionToken);
    return await generateTokenResponse(roomId, username, token);
  } catch (err) {
    console.error('POST /api/livekit/token error:', err);
    return NextResponse.json(
      { error: 'Ошибка генерации LiveKit токена.' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const roomId = req.nextUrl.searchParams.get('roomId')?.trim();
  const username = req.nextUrl.searchParams.get('username')?.trim();
  const token = extractSessionToken(req);

  if (!roomId || !username) {
    return NextResponse.json(
      { error: 'Требуются параметры roomId и username.' },
      { status: 400 }
    );
  }

  return await generateTokenResponse(roomId, username, token);
}
