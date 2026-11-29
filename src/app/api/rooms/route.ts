import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { generateRoomCode } from '@/lib/utils';
import { AVATAR_COLORS } from '@/data/gameData';
import { createLogEntry } from '@/lib/game/engine';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { playerName?: string };
    const playerName = body.playerName?.trim() ?? '';

    if (playerName.length < 1 || playerName.length > 32) {
      return NextResponse.json(
        { error: 'Имя игрока должно содержать от 1 до 32 символов.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Генерируем уникальный код комнаты (4-6 символов)
    let code = generateRoomCode(6);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const { data: existing } = await admin
        .from('rooms')
        .select('id')
        .eq('code', code)
        .maybeSingle();
      if (!existing) break;
      code = generateRoomCode(6);
    }

    const { data: room, error: roomErr } = await admin
      .from('rooms')
      .insert({
        code,
        status: 'lobby',
        round: 0,
        bunker_capacity: 2,
        game_log: [createLogEntry(0, `Комната ${code} создана игроком ${playerName}.`, 'system')],
      })
      .select('*')
      .single();

    if (roomErr || !room) {
      return NextResponse.json(
        { error: roomErr?.message ?? 'Не удалось создать комнату.' },
        { status: 500 }
      );
    }

    const avatarColor = AVATAR_COLORS[0];

    const { data: player, error: playerErr } = await admin
      .from('players')
      .insert({
        room_id: room.id,
        name: playerName,
        avatar_color: avatarColor,
        is_host: true,
        is_bot: false,
        is_alive: true,
        seat_index: 0,
        cards: {},
      })
      .select('*')
      .single();

    if (playerErr || !player) {
      await admin.from('rooms').delete().eq('id', room.id);
      return NextResponse.json(
        { error: playerErr?.message ?? 'Не удалось создать игрока.' },
        { status: 500 }
      );
    }

    await admin
      .from('rooms')
      .update({ host_player_id: player.id })
      .eq('id', room.id);

    return NextResponse.json({
      code: room.code,
      roomId: room.id,
      playerId: player.id,
      sessionToken: player.session_token,
    });
  } catch (err) {
    console.error('POST /api/rooms error:', err);
    return NextResponse.json(
      { error: 'Внутренняя ошибка сервера при создании комнаты.' },
      { status: 500 }
    );
  }
}
