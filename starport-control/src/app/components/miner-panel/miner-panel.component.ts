import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Observable, map } from 'rxjs';
import { GameStateService } from '../../services/game-state.service';
import { GameState } from '../../models/game-state.model';
import { formatCredits, formatNumber } from '../../utils/format';

interface MinerViewModel {
  count: number;
  totalRate: string;
  nextCost: string;
  canAfford: boolean;
}

@Component({
  selector: 'app-miner-panel',
  standalone: true,
  imports: [AsyncPipe],
  templateUrl: './miner-panel.component.html',
  styleUrls: ['./miner-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MinerPanelComponent {
  vm$: Observable<MinerViewModel>;

  constructor(private gameState: GameStateService) {
    this.vm$ = this.gameState.state$.pipe(map(s => this.buildViewModel(s)));
  }

  buyMiner(): void {
    this.gameState.buyMiner();
  }

  private buildViewModel(s: GameState): MinerViewModel {
    const { rocky } = s.miners;
    const cost = this.gameState.getMinerCost(rocky);
    return {
      count: rocky.count,
      totalRate: formatNumber(rocky.count * rocky.ratePerShip) + '/s',
      nextCost: formatCredits(cost),
      canAfford: s.credits >= cost,
    };
  }
}
