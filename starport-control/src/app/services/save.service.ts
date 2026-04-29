// Persistence layer — serialises/deserialises GameState to localStorage.
// The lastTickTimestamp written here is used by TickService to calculate
// how much offline time has elapsed on next load.

import { Injectable } from '@angular/core';
import { GameState } from '../models/game-state.model';

const SAVE_KEY = 'starport_save';

@Injectable({ providedIn: 'root' })
export class SaveService {
  save(state: GameState): void {
    const withTimestamp: GameState = {
      ...state,
      lastTickTimestamp: Date.now(),
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(withTimestamp));
    } catch {
      // localStorage may be unavailable in private browsing — fail silently
      console.warn('SaveService: could not write to localStorage');
    }
  }

  load(): GameState | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as GameState;
    } catch {
      console.warn('SaveService: failed to parse save data, starting fresh');
      return null;
    }
  }

  reset(): void {
    localStorage.removeItem(SAVE_KEY);
  }
}
