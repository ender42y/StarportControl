// Game loop service — drives all per-second simulation logic.
// start() is called once from AppComponent.ngOnInit (not the constructor)
// so tests can construct the service without triggering an interval.

import { Injectable } from '@angular/core';
import { GameState } from '../models/game-state.model';
import { GameStateService } from './game-state.service';
import { SaveService } from './save.service';

@Injectable({ providedIn: 'root' })
export class TickService {
  // Save every 10 ticks (~10 seconds) to avoid thrashing localStorage
  private tickCount = 0;
  private readonly SAVE_INTERVAL = 10;

  constructor(
    private gameState: GameStateService,
    private saveService: SaveService,
  ) {}

  /**
   * Called once from AppComponent.ngOnInit.
   * First applies any offline progress accumulated since the last save,
   * then kicks off the 1-second interval.
   */
  start(): void {
    this.applyOfflineProgress();
    setInterval(() => this.tick(), 1000);
  }

  /** Apply time elapsed since the game was last open, up to offlineCapSeconds */
  private applyOfflineProgress(): void {
    const state = this.gameState.getState();
    const elapsedMs = Date.now() - state.lastTickTimestamp;
    const elapsedSeconds = Math.min(elapsedMs / 1000, state.offlineCapSeconds);

    if (elapsedSeconds >= 1) {
      this.tick(elapsedSeconds);
    }
  }

  /** One simulation step. deltaSeconds defaults to 1 (real-time tick). */
  tick(deltaSeconds = 1): void {
    this.gameState.setState(s => this.computeNextState(s, deltaSeconds));

    this.tickCount++;
    if (this.tickCount % this.SAVE_INTERVAL === 0) {
      this.saveService.save(this.gameState.getState());
    }
  }

  /**
   * Pure function: given the current state and a time delta, return the next state.
   * Keeping this pure makes it easy to test and reason about.
   */
  private computeNextState(s: GameState, delta: number): GameState {
    let oreBin = s.starport.oreBin.amount;
    let credits = s.credits;
    let totalOreHauled = s.totalOreHauled;
    let totalCreditsEarned = s.totalCreditsEarned;
    let tripProgress = s.traders.basic.tripProgress;

    // --- 1. Miner inflow ---
    // Excess ore is simply not gathered (bin is full), so we cap at capacity.
    const inflow = s.miners.rocky.count * s.miners.rocky.ratePerShip * delta;
    oreBin = Math.min(oreBin + inflow, s.starport.oreBin.capacity);

    // --- 2. Trader outflow ---
    const { basic } = s.traders;
    // Total throughput in tons/second if the bin is always full
    const totalThroughput =
      (basic.count * basic.cargoCapacityPerShip) / basic.tripDurationSeconds;

    let oreToDeliver = 0;

    if (totalThroughput < 1) {
      // --- Discrete trip mode ---
      // Advance trip clock and check for completed trips.
      tripProgress += delta;
      if (tripProgress >= basic.tripDurationSeconds) {
        const tripsCompleted = Math.floor(tripProgress / basic.tripDurationSeconds);
        tripProgress = tripProgress % basic.tripDurationSeconds;

        const totalCargoRequested =
          tripsCompleted *
          basic.count *
          basic.cargoCapacityPerShip *
          (basic.cargoRatioOre / 100);

        // If ore ratio is 0, ships fly empty on ore (still travels, earns nothing for ore)
        oreToDeliver =
          basic.cargoRatioOre === 0
            ? 0
            : Math.min(totalCargoRequested, oreBin);
      }
    } else {
      // --- Continuous mode (high trader count) ---
      // Skip trip tracking; drain the bin at a steady rate each tick.
      const oreDrainRate = totalThroughput * (basic.cargoRatioOre / 100);
      oreToDeliver = Math.min(oreDrainRate * delta, oreBin);
    }

    if (oreToDeliver > 0) {
      oreBin -= oreToDeliver;
      const earned = oreToDeliver * s.oreValuePerTon;
      credits += earned;
      totalOreHauled += oreToDeliver;
      totalCreditsEarned += earned;
    }

    return {
      ...s,
      credits,
      totalOreHauled,
      totalCreditsEarned,
      starport: {
        ...s.starport,
        oreBin: { ...s.starport.oreBin, amount: oreBin },
      },
      traders: {
        ...s.traders,
        basic: { ...s.traders.basic, tripProgress },
      },
    };
  }
}
