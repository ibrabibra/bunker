export interface PlayerSession {
  playerId: string;
  sessionToken: string;
  playerName: string;
}

const storageKey = (code: string) =>
  `bunker_session_${code.trim().toUpperCase()}`;

export function getSavedSession(code: string): PlayerSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey(code));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlayerSession>;
    if (!parsed.playerId || !parsed.sessionToken || !parsed.playerName) {
      return null;
    }
    return parsed as PlayerSession;
  } catch {
    return null;
  }
}

export function saveSession(code: string, session: PlayerSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey(code), JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedPlayerName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem('bunker_last_player_name') ?? '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('bunker_last_player_name', name);
  } catch {
    // Ignore storage quota errors
  }
}
