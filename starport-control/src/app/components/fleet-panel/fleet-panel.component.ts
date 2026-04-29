// Fleet panel — miners and traders with buy buttons and cargo ratio control.

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AsyncPipe, NgClass } from '@angular/common';
import { Observable, map } from 'rxjs';
import { GameStateService } from '../../services/game-state.service';
import { GameState } from '../../models/game-state.model';
import { formatCredits, formatNumber } from '../../utils/format';

interface FleetViewModel {
  // Miner
  minerCount: number;
  minerTotalRate: string;
  minerCost: string;
  minerCostRaw: number;
  canAffordMiner: boolean;

  // Trader
  traderCount: number;
  traderThroughput: string;
  traderCost: string;
  traderCostRaw: number;
  canAffordTrader: boolean;
  cargoRatioOre: number;

  // Trip progress (only meaningful in discrete mode)
  showTripBar: boolean;
  tripProgressPercent: number;

  // Haul efficiency indicator
  haulEfficiencyPercent: number;
  haulEfficiencyClass: 'good' | 'medium' | 'poor';
}

@Component({
  selector: 'app-fleet-panel',
  standalone: true,
  imports: [AsyncPipe, NgClass],
  templateUrl: './fleet-panel.component.html',
  styleUrls: ['./fleet-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FleetPanelComponent {
  vm$: Observable<FleetViewModel>;

  constructor(private gameState: GameStateService) {
    this.vm$ = this.gameState.state$.pipe(map(s => this.buildViewModel(s)));
  }

  buyMiner(): void {
    this.gameState.buyMiner();
  }

  buyTrader(): void {
    this.gameState.buyTrader();
  }

  onCargoRatioChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.gameState.setCargoRatio(Number(input.value));
  }

  private buildViewModel(s: GameState): FleetViewModel {
    const { rocky } = s.miners;
    const { basic } = s.traders;

    const minerCostRaw = this.gameState.getMinerCost(rocky);
    const traderCostRaw = this.gameState.getTraderCost(basic);

    const throughput = (basic.count * basic.cargoCapacityPerShip) / basic.tripDurationSeconds;
    const isDiscrete = throughput < 1;

    // Trip bar only makes sense in discrete mode
    const tripProgressPercent = isDiscrete
      ? (basic.tripProgress / basic.tripDurationSeconds) * 100
      : 0;

    // Haul efficiency: how much of total cargo capacity is actually filled with ore
    // In discrete mode we check what the bin can supply vs what was requested
    const totalCapacityPerTrip = basic.count * basic.cargoCapacityPerShip;
    const oreRequested = totalCapacityPerTrip * (basic.cargoRatioOre / 100);
    // Use a proxy: ratio of oreRequested to total capacity (bin fill affects real delivery
    // but for the indicator we show configured ratio as the efficiency signal)
    const haulEfficiencyPercent = totalCapacityPerTrip > 0
      ? (oreRequested / totalCapacityPerTrip) * 100
      : 0;

    let haulEfficiencyClass: 'good' | 'medium' | 'poor';
    if (haulEfficiencyPercent > 80) haulEfficiencyClass = 'good';
    else if (haulEfficiencyPercent >= 40) haulEfficiencyClass = 'medium';
    else haulEfficiencyClass = 'poor';

    return {
      minerCount: rocky.count,
      minerTotalRate: formatNumber(rocky.count * rocky.ratePerShip) + '/s',
      minerCost: formatCredits(minerCostRaw),
      minerCostRaw,
      canAffordMiner: s.credits >= minerCostRaw,

      traderCount: basic.count,
      traderThroughput: throughput.toFixed(2) + ' T/s',
      traderCost: formatCredits(traderCostRaw),
      traderCostRaw,
      canAffordTrader: s.credits >= traderCostRaw,
      cargoRatioOre: basic.cargoRatioOre,

      showTripBar: isDiscrete,
      tripProgressPercent,

      haulEfficiencyPercent,
      haulEfficiencyClass,
    };
  }
}
