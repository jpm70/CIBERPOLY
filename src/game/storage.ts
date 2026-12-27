import { GameSnapshot } from './types';

export const SAVE_STORAGE_KEY = 'ciberpoly_save_v1';
export const SAVE_VERSION = 1;

export function saveGameState(snapshot: GameSnapshot): void {
  try {
    if (snapshot.screen !== 'playing' && snapshot.screen !== 'gameover') return;
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore quota errors
  }
}

export function loadSavedGame(): GameSnapshot | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameSnapshot;
    if (
      !parsed ||
      parsed.version !== SAVE_VERSION ||
      !Array.isArray(parsed.players) ||
      parsed.players.length < 2 ||
      !parsed.properties
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
