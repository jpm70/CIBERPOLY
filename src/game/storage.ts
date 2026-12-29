import { isValidSnapshot } from './engine';
import { GameSnapshot } from './types';

export const SAVE_STORAGE_KEY = 'ghostbunker_save_v2';

export function saveGameState(snapshot: GameSnapshot): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Sin espacio o almacenamiento bloqueado: se juega sin guardar
  }
}

export function loadSavedGame(): GameSnapshot | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SAVE_STORAGE_KEY) ?? 'null');
    return isValidSnapshot(parsed) ? parsed : null;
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
