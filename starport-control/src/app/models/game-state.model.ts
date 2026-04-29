// Core data models for Starport Control idle game.
// All game state is captured in GameState — no mutable singletons elsewhere.

export interface MinerFleet {
  count: number;        // number of ships owned
  ratePerShip: number;  // ore tons per second per ship (rocky: 0.1)
  baseCost: number;     // credit cost of the first ship purchase (50 cr)
  costScaling: number;  // multiplier applied per ship already owned (1.15)
}

export interface TraderFleet {
  count: number;
  cargoCapacityPerShip: number;  // tons of cargo each ship can haul (10)
  tripDurationSeconds: number;   // how long one round trip takes in seconds (60)
  tripProgress: number;          // seconds elapsed on the current trip (0..tripDuration)
  cargoRatioOre: number;         // 0–100: percentage of cargo allocated to ore
  baseCost: number;              // credit cost of the first trader (250 cr)
  costScaling: number;           // multiplier per trader already owned (1.2)
}

export interface ResourceBin {
  amount: number;    // current tons stored (fractional OK during computation)
  capacity: number;  // maximum tons the bin can hold (100)
}

export interface GameState {
  credits: number;
  totalOreHauled: number;     // lifetime ore hauled in tons — for milestone tracking
  totalCreditsEarned: number; // running total credits ever earned
  offlineCapSeconds: number;  // maximum offline time to simulate (3600 = 1 hour)
  lastTickTimestamp: number;  // Date.now() value when state was last saved/ticked
  starport: {
    oreBin: ResourceBin;
  };
  miners: {
    rocky: MinerFleet;
  };
  traders: {
    basic: TraderFleet;
  };
  oreValuePerTon: number; // credits earned per ton of ore delivered (5 cr base)
}
