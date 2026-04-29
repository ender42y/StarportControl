// Stats panel — station ledger showing credits, totals, and income rate.

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Observable, map } from 'rxjs';
import { GameStateService } from '../../services/game-state.service';
import { GameState } from '../../models/game-state.model';
import { formatCredits, formatNumber } from '../../utils/format';

interface StatsViewModel {
  credits: string;
  totalOreHauled: string;
  totalCreditsEarned: string;
  creditsPerHour: string;
}

@Component({
  selector: 'app-stats-panel',
  standalone: true,
  imports: [AsyncPipe],
  templateUrl: './stats-panel.component.html',
  styleUrls: ['./stats-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatsPanelComponent {
  vm$: Observable<StatsViewModel>;

  constructor(private gameState: GameStateService) {
    this.vm$ = this.gameState.state$.pipe(map(s => this.buildViewModel(s)));
  }

  private buildViewModel(s: GameState): StatsViewModel {
    // Credits/hour: sustained ore delivery rate × ore value × seconds-per-hour
    // This uses the configured throughput, not actual bin-limited delivery
    const throughputPerSec =
      (s.traders.basic.count * s.traders.basic.cargoCapacityPerShip) /
      s.traders.basic.tripDurationSeconds;
    const oreDeliveryPerSec = throughputPerSec * (s.traders.basic.cargoRatioOre / 100);
    const creditsPerHour = oreDeliveryPerSec * s.oreValuePerTon * 3600;

    return {
      credits: formatCredits(s.credits),
      totalOreHauled: formatNumber(s.totalOreHauled) + ' T',
      totalCreditsEarned: formatCredits(s.totalCreditsEarned),
      creditsPerHour: formatCredits(creditsPerHour) + '/HR',
    };
  }
}
