// Central state store for all game data.
// All mutations go through setState() to keep the BehaviorSubject as the
// single source of truth and make state changes easy to trace.

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { GameState, MinerFleet, TraderFleet } from '../models/game-state.model';

function buildInitialState(): GameState {
  return {
    credits: 0,
    totalOreHauled: 0,
    totalCreditsEarned: 0,
    offlineCapSeconds: 3600,
    lastTickTimestamp: Date.now(),
    starport: {
      oreBin: { amount: 0, capacity: 100 },
    },
    miners: {
      rocky: {
        count: 1,
        ratePerShip: 0.1,
        baseCost: 50,
        costScaling: 1.15,
      },
    },
    traders: {
      basic: {
        count: 1,
        cargoCapacityPerShip: 10,
        tripDurationSeconds: 60,
        tripProgress: 0,
        cargoRatioOre: 100,
        baseCost: 250,
        costScaling: 1.2,
      },
    },
    oreValuePerTon: 5,
  };
}

@Injectable({ providedIn: 'root' })
export class GameStateService {
  private _state$ = new BehaviorSubject<GameState>(buildInitialState());

  /** Read-only stream; components subscribe via async pipe */
  readonly state$: Observable<GameState> = this._state$.asObservable();

  /** Synchronous snapshot — use inside services that need current values */
  getState(): GameState {
    return this._state$.getValue();
  }

  /**
   * Immutable update pattern: pass a pure function that receives the current
   * state and returns the next state. Never mutate the argument directly.
   */
  setState(updater: (s: GameState) => GameState): void {
    this._state$.next(updater(this._state$.getValue()));
  }

  // --- Cost helpers ---

  /** Next purchase cost for a miner fleet, scaling by ships already owned */
  getMinerCost(fleet: MinerFleet): number {
    return Math.round(fleet.baseCost * Math.pow(fleet.costScaling, fleet.count));
  }

  /** Next purchase cost for a trader fleet, scaling by traders already owned */
  getTraderCost(fleet: TraderFleet): number {
    return Math.round(fleet.baseCost * Math.pow(fleet.costScaling, fleet.count));
  }

  // --- Purchase actions ---

  buyMiner(): void {
    const state = this.getState();
    const cost = this.getMinerCost(state.miners.rocky);
    if (state.credits < cost) return;

    this.setState(s => ({
      ...s,
      credits: s.credits - cost,
      miners: {
        ...s.miners,
        rocky: { ...s.miners.rocky, count: s.miners.rocky.count + 1 },
      },
    }));
  }

  buyTrader(): void {
    const state = this.getState();
    const cost = this.getTraderCost(state.traders.basic);
    if (state.credits < cost) return;

    this.setState(s => ({
      ...s,
      credits: s.credits - cost,
      traders: {
        ...s.traders,
        basic: { ...s.traders.basic, count: s.traders.basic.count + 1 },
      },
    }));
  }

  /** Set the ore-to-cargo percentage for the basic trader fleet (clamped 0–100) */
  setCargoRatio(percent: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    this.setState(s => ({
      ...s,
      traders: {
        ...s.traders,
        basic: { ...s.traders.basic, cargoRatioOre: clamped },
      },
    }));
  }

  /** Replace the entire state (used by SaveService on load) */
  loadState(state: GameState): void {
    this._state$.next(state);
  }
}
