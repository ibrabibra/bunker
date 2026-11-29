export type GameStatus =
  | 'lobby'
  | 'reveal'
  | 'discussion'
  | 'voting'
  | 'finished';

export type TraitKey =
  | 'profession'
  | 'health'
  | 'biology'
  | 'hobby'
  | 'luggage'
  | 'fact';

export interface TraitCard {
  value: string;
  isRevealed: boolean;
}

export interface ActionCard {
  id: string;
  title: string;
  description: string;
  effectType: string;
  isRevealed: boolean;
  isUsed: boolean;
}

export interface PlayerCards {
  profession: TraitCard;
  health: TraitCard;
  biology: TraitCard;
  hobby: TraitCard;
  luggage: TraitCard;
  fact: TraitCard;
  actionCard?: ActionCard;
}

/**
 * Anti-Cheat DTO: unrevealed cards of other players MUST be `null` before
 * leaving the server. Only the owning player receives their own unrevealed cards.
 */
export type PublicPlayerCards = {
  [K in TraitKey]: TraitCard | null;
} & {
  actionCard?: ActionCard | null;
};

export interface BunkerThreat {
  id: string;
  title: string;
  description: string;
  round: number;
}

export interface Catastrophe {
  id: string;
  title: string;
  description: string;
  bunkerFeatures: [string, string];
  threats?: BunkerThreat[];
}

export interface VoteRecordItem {
  voterName: string;
  targetName: string;
}

export interface GameLogEntry {
  id: string;
  timestamp: string;
  round: number;
  message: string;
  type: 'system' | 'reveal' | 'vote' | 'exile' | 'action' | 'threat';
  votes?: VoteRecordItem[];
}

export interface FinalSummary {
  survived: boolean;
  score: number;
  headline: string;
  details: string[];
}

export interface RoomRecord {
  id: string;
  code: string;
  host_player_id: string | null;
  status: GameStatus;
  round: number;
  bunker_capacity: number;
  catastrophe: Catastrophe | null;
  current_turn_player_id: string | null;
  reveal_order: string[];
  phase_ends_at: string | null;
  game_log: GameLogEntry[];
  final_summary: FinalSummary | null;
  state_version: number;
  created_at: string;
  updated_at: string;
}

export interface PlayerRecord {
  id: string;
  room_id: string;
  name: string;
  avatar_color: string;
  session_token: string;
  is_host: boolean;
  is_bot: boolean;
  is_alive: boolean;
  seat_index: number;
  cards: PlayerCards | Record<string, never>;
  has_revealed_this_round: boolean;
  voted_for_player_id: string | null;
  joined_at: string;
}

/**
 * Client-safe representation of a player. Never contains `session_token`
 * and masks unrevealed cards for non-owners.
 */
export interface PublicPlayer {
  id: string;
  roomId: string;
  name: string;
  avatarColor: string;
  isHost: boolean;
  isBot: boolean;
  isAlive: boolean;
  seatIndex: number;
  cards: PublicPlayerCards;
  hasRevealedThisRound: boolean;
  hasVoted: boolean;
  votedForPlayerId: string | null;
  joinedAt: string;
}

export interface SanitizedRoomState {
  room: RoomRecord;
  players: PublicPlayer[];
  currentPlayerId: string | null;
}
