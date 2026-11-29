import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { extractSessionToken, loadRoomAndPlayers } from '@/lib/game/roomLookup';
import { AVATAR_COLORS } from '@/data/gameData';
import { createLogEntry } from '@/lib/game/engine';

export async function POST(
  req: NextRequest,
  context: { params: { code: string } }
) {
  try {
    const body = (await req.json()) as {
      playerName?: string;
      sessionToken?: string;
    };

    const admin = createAdminClient();
    const loaded = await loadRoomAndPlayers(admin, context.params.code);

    if (!loaded) {
      return NextResponse.json(
        { error: 'Комната с таким кодом не найдена.' },
        { status: 404 }
      );
    }

    const { room, players } = loaded;
    const token = extractSessionToken(req, body.sessionToken);

    // Если игрок уже в комнате с этим sessionToken — переподключаем (даже если игра идет)
    if (token) {
      const existingByToken = players.find((p) => p.session_token === token);
      if (existingByToken) {
        return NextResponse.json({
          code: room.code,
          roomId: room.id,
          playerId: existingByToken.id,
          sessionToken: existingByToken.session_token,
        });
      }
    }

    if (room.status !== 'lobby') {
      return NextResponse.json(
        { error: 'Игра в этой комнате уже началась.' },
        { status: 409 }
      );
    }

    const playerName = body.playerName?.trim() ?? '';
    if (playerName.length < 1 || playerName.length > 32) {
      return NextResponse.json(
        { error: 'Имя игрока должно содержать от 1 до 32 символов.' },
        { status: 400 }
      );
    }

    const nameTaken = players.some(
      (p) => p.name.toLowerCase() === playerName.toLowerCase()
    );
    if (nameTaken) {
      return NextResponse.json(
        { error: 'Игрок с таким именем уже есть в комнате.' },
        { status: 409 }
      );
    }

    if (players.length >= 12) {
      return NextResponse.json(
        { error: 'Комната заполнена (максимум 12 игроков).' },
        { status: 409 }
      );
    }

    const seatIndex =
      players.length > 0
        ? Math.max(...players.map((p) => p.seat_index)) + 1
        : 0;
    const avatarColor = AVATAR_COLORS[players.length % AVATAR_COLORS.length];

    const { data: player, error: insertErr } = await admin
      .from('players')
      .insert({
        room_id: room.id,
        name: playerName,
        avatar_color: avatarColor,
        is_host: false,
        is_bot: false,
        is_alive: true,
        seat_index: seatIndex,
        cards: {},
      })
      .select('*')
      .single();

    if (insertErr || !player) {
      return NextResponse.json(
        { error: insertErr?.message ?? 'Не удалось присоединиться к комнате.' },
        { status: 500 }
      );
    }

    const logs = [
      ...(room.game_log ?? []),
      createLogEntry(0, `${playerName} вошёл(а) в лобби.`, 'system'),
    ];
    await admin.from('rooms').update({ game_log: logs }).eq('id', room.id);

    return NextResponse.json({
      code: room.code,
      roomId: room.id,
      playerId: player.id,
      sessionToken: player.session_token,
    });
  } catch (err) {
    console.error('POST /api/rooms/[code]/join error:', err);
    return NextResponse.json(
      { error: 'Внутренняя ошибка сервера при входе в комнату.' },
      { status: 500 }
    );
  }
}
