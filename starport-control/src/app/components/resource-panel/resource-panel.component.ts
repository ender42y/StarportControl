// Resource panel — displays the starport ore bin status.
// Shows current fill level, inflow/outflow rates, and a progress bar.

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Observable, map } from 'rxjs';
import { GameStateService } from '../../services/game-state.service';
import { GameState } from '../../models/game-state.model';
import { formatNumber } from '../../utils/format';

interface ResourceViewModel {
  oreBinAmount: string;
  oreBinCapacity: number;
  fillPercent: number;
  fillPercentLabel: string;
  inflowRatePerSec: string;
  outflowRatePerSec: string;
}

@Component({
  selector: 'app-resource-panel',
  standalone: true,
  imports: [AsyncPipe],
  templateUrl: './resource-panel.component.html',
  styleUrls: ['./resource-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourcePanelComponent {
  vm$: Observable<ResourceViewModel>;

  constructor(private gameState: GameStateService) {
    this.vm$ = this.gameState.state$.pipe(map(s => this.buildViewModel(s)));
  }

  private buildViewModel(s: GameState): ResourceViewModel {
    const bin = s.starport.oreBin;
    const fillPercent = bin.capacity > 0
      ? Math.min((bin.amount / bin.capacity) * 100, 100)
      : 0;

    // Inflow: all miners combined
    const inflowPerSec = s.miners.rocky.count * s.miners.rocky.ratePerShip;

    // Outflow: ore drain rate per second (what traders actually pull)
    const throughput =
      (s.traders.basic.count * s.traders.basic.cargoCapacityPerShip) /
      s.traders.basic.tripDurationSeconds;
    const outflowPerSec = throughput * (s.traders.basic.cargoRatioOre / 100);

    return {
      oreBinAmount: formatNumber(bin.amount),
      oreBinCapacity: bin.capacity,
      fillPercent,
      fillPercentLabel: fillPercent.toFixed(0) + '%',
      inflowRatePerSec: formatNumber(inflowPerSec) + '/s',
      outflowRatePerSec: formatNumber(outflowPerSec) + '/s',
    };
  }
}
