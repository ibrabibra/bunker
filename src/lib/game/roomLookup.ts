import type { NextRequest } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PlayerRecord, RoomRecord } from '@/types/game';

export function extractSessionToken(
  req: NextRequest,
  bodyToken?: string | null
): string | null {
  if (bodyToken && typeof bodyToken === 'string') {
    return bodyToken.trim();
  }
  const headerToken = req.headers.get('x-session-token');
  if (headerToken) return headerToken.trim();

  const queryToken = req.nextUrl.searchParams.get('token');
  if (queryToken) return queryToken.trim();

  return null;
}

export async function loadRoomAndPlayers(
  admin: SupabaseClient,
  code: string
): Promise<{ room: RoomRecord; players: PlayerRecord[] } | null> {
  const normalizedCode = code.trim().toUpperCase();

  const { data: room, error: roomError } = await admin
    .from('rooms')
    .select('*')
    .eq('code', normalizedCode)
    .maybeSingle<RoomRecord>();

  if (roomError || !room) {
    return null;
  }

  const { data: players, error: playersError } = await admin
    .from('players')
    .select('*')
    .eq('room_id', room.id)
    .order('seat_index', { ascending: true });

  if (playersError || !players) {
    return null;
  }

  return {
    room,
    players: players as PlayerRecord[],
  };
}
