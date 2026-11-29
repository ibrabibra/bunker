import type {
  ActionCard,
  PlayerCards,
  PlayerRecord,
  PublicPlayer,
  PublicPlayerCards,
  RoomRecord,
  SanitizedRoomState,
  TraitCard,
  TraitKey,
} from '@/types/game';

const TRAIT_KEYS: TraitKey[] = [
  'profession',
  'health',
  'biology',
  'hobby',
  'luggage',
  'fact',
];

function sanitizePlayerCards(
  rawCards: PlayerCards | Record<string, never>,
  isOwnerOrFinished: boolean
): PublicPlayerCards {
  const result: Partial<PublicPlayerCards> = {};

  for (const key of TRAIT_KEYS) {
    const card = (rawCards as Partial<Record<TraitKey, TraitCard>>)[key];
    if (!card) {
      result[key] = null;
      continue;
    }

    if (isOwnerOrFinished || card.isRevealed) {
      result[key] = card;
    } else {
      result[key] = null;
    }
  }

  const actionCard = (rawCards as { actionCard?: ActionCard }).actionCard;
  if (actionCard && (isOwnerOrFinished || actionCard.isRevealed)) {
    result.actionCard = actionCard;
  } else {
    result.actionCard = null;
  }

  return result as PublicPlayerCards;
}

/**
 * Anti-Cheat фильтр: никогда не возвращает чужие закрытые карты (`isRevealed === false`)
 * и никогда не отдаёт `session_token` на клиент.
 */
export function sanitizeRoomState(
  room: RoomRecord,
  players: PlayerRecord[],
  requesterPlayerId: string | null
): SanitizedRoomState {
  const isFinished = room.status === 'finished';

  const sortedPlayers = [...players].sort(
    (a, b) => a.seat_index - b.seat_index
  );

  const publicPlayers: PublicPlayer[] = sortedPlayers.map((player) => {
    const isOwner = requesterPlayerId !== null && player.id === requesterPlayerId;
    const canSeeHidden = isOwner || isFinished;

    return {
      id: player.id,
      roomId: player.room_id,
      name: player.name,
      avatarColor: player.avatar_color,
      isHost: player.is_host,
      isBot: player.is_bot,
      isAlive: player.is_alive,
      seatIndex: player.seat_index,
      cards: sanitizePlayerCards(player.cards, canSeeHidden),
      hasRevealedThisRound: player.has_revealed_this_round,
      hasVoted: Boolean(player.voted_for_player_id),
      votedForPlayerId:
        room.status === 'voting' || isFinished || isOwner
          ? player.voted_for_player_id
          : null,
      joinedAt: player.joined_at,
    };
  });

  return {
    room,
    players: publicPlayers,
    currentPlayerId: requesterPlayerId,
  };
}
