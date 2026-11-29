import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { extractSessionToken, loadRoomAndPlayers } from '@/lib/game/roomLookup';
import { AVATAR_COLORS, BOT_NAMES } from '@/data/gameData';
import { createLogEntry } from '@/lib/game/engine';

export async function POST(
  req: NextRequest,
  context: { params: { code: string } }
) {
  try {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEV_BOTS !== 'true') {
      return NextResponse.json(
        { error: 'Добавление ботов доступно только в dev-режиме.' },
        { status: 403 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      sessionToken?: string;
      count?: number;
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
        { error: 'Только хост может добавлять ботов.' },
        { status: 403 }
      );
    }

    if (room.status !== 'lobby') {
      return NextResponse.json(
        { error: 'Ботов можно добавлять только в лобби.' },
        { status: 400 }
      );
    }

    const desiredCount = Math.min(
      Math.max(1, body.count ?? Math.max(1, 4 - players.length)),
      12 - players.length
    );

    if (desiredCount <= 0) {
      return NextResponse.json(
        { error: 'Комната уже заполнена.' },
        { status: 400 }
      );
    }

    const existingNames = new Set(players.map((p) => p.name.toLowerCase()));
    let nextSeat =
      players.length > 0
        ? Math.max(...players.map((p) => p.seat_index)) + 1
        : 0;

    const toInsert = [];
    const addedNames: string[] = [];

    for (let i = 0; i < desiredCount; i += 1) {
      let botName =
        BOT_NAMES.find((n) => !existingNames.has(n.toLowerCase())) ??
        `Бот-${players.length + i + 1}`;
      let suffix = 2;
      while (existingNames.has(botName.toLowerCase())) {
        botName = `Бот-${players.length + i + suffix}`;
        suffix += 1;
      }
      existingNames.add(botName.toLowerCase());
      addedNames.push(botName);

      toInsert.push({
        room_id: room.id,
        name: botName,
        avatar_color:
          AVATAR_COLORS[(players.length + i) % AVATAR_COLORS.length],
        is_host: false,
        is_bot: true,
        is_alive: true,
        seat_index: nextSeat,
        cards: {},
      });
      nextSeat += 1;
    }

    const { error: insertErr } = await admin.from('players').insert(toInsert);
    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    const logs = [
      ...(room.game_log ?? []),
      createLogEntry(
        0,
        `Добавлены тестовые боты: ${addedNames.join(', ')}.`,
        'system'
      ),
    ];
    await admin.from('rooms').update({ game_log: logs }).eq('id', room.id);

    return NextResponse.json({ added: addedNames.length });
  } catch (err) {
    console.error('POST /api/rooms/[code]/bots error:', err);
    return NextResponse.json(
      { error: 'Ошибка добавления ботов.' },
      { status: 500 }
    );
  }
}
