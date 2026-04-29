import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AsyncPipe, NgClass } from '@angular/common';
import { Observable, map } from 'rxjs';
import { GameStateService } from '../../services/game-state.service';
import { GameState } from '../../models/game-state.model';
import { formatCredits, formatNumber } from '../../utils/format';

interface TraderViewModel {
  count: number;
  throughput: string;
  nextCost: string;
  canAfford: boolean;
  cargoRatioOre: number;
  showTripBar: boolean;
  tripProgressPercent: number;
  haulEfficiencyPercent: number;
  haulEfficiencyClass: 'good' | 'medium' | 'poor';
}

@Component({
  selector: 'app-trader-panel',
  standalone: true,
  imports: [AsyncPipe, NgClass],
  templateUrl: './trader-panel.component.html',
  styleUrls: ['./trader-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TraderPanelComponent {
  vm$: Observable<TraderViewModel>;

  constructor(private gameState: GameStateService) {
    this.vm$ = this.gameState.state$.pipe(map(s => this.buildViewModel(s)));
  }

  buyTrader(): void {
    this.gameState.buyTrader();
  }

  onCargoRatioChange(event: Event): void {
    this.gameState.setCargoRatio(Number((event.target as HTMLInputElement).value));
  }

  private buildViewModel(s: GameState): TraderViewModel {
    const { basic } = s.traders;
    const cost = this.gameState.getTraderCost(basic);
    const throughput = (basic.count * basic.cargoCapacityPerShip) / basic.tripDurationSeconds;
    const isDiscrete = throughput < 1;

    const totalCapacityPerTrip = basic.count * basic.cargoCapacityPerShip;
    const oreRequested = totalCapacityPerTrip * (basic.cargoRatioOre / 100);
    const haulEfficiencyPercent = totalCapacityPerTrip > 0
      ? (oreRequested / totalCapacityPerTrip) * 100
      : 0;

    let haulEfficiencyClass: 'good' | 'medium' | 'poor';
    if (haulEfficiencyPercent > 80) haulEfficiencyClass = 'good';
    else if (haulEfficiencyPercent >= 40) haulEfficiencyClass = 'medium';
    else haulEfficiencyClass = 'poor';

    return {
      count: basic.count,
      throughput: formatNumber(throughput) + ' T/s',
      nextCost: formatCredits(cost),
      canAfford: s.credits >= cost,
      cargoRatioOre: basic.cargoRatioOre,
      showTripBar: isDiscrete,
      tripProgressPercent: isDiscrete
        ? (basic.tripProgress / basic.tripDurationSeconds) * 100
        : 0,
      haulEfficiencyPercent,
      haulEfficiencyClass,
    };
  }
}
