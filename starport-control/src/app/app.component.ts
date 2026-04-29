// Root component — bootstraps the game loop and lays out the three panels.
// TickService is injected here so it stays alive for the app's lifetime,
// and start() is called in ngOnInit (not the constructor) to allow tests
// to construct TickService without accidentally starting an interval.

import { ChangeDetectionStrategy, Component, HostListener, OnInit } from '@angular/core';
import { ResourcePanelComponent } from './components/resource-panel/resource-panel.component';
import { MinerPanelComponent } from './components/miner-panel/miner-panel.component';
import { TraderPanelComponent } from './components/trader-panel/trader-panel.component';
import { StatsPanelComponent } from './components/stats-panel/stats-panel.component';
import { TickService } from './services/tick.service';
import { SaveService } from './services/save.service';
import { GameStateService } from './services/game-state.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MinerPanelComponent, ResourcePanelComponent, TraderPanelComponent, StatsPanelComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent implements OnInit {
  constructor(
    private tickService: TickService,
    private saveService: SaveService,
    private gameState: GameStateService,
  ) {}

  ngOnInit(): void {
    const saved = this.saveService.load();
    if (saved) {
      this.gameState.loadState(saved);
    }
    this.tickService.start();
  }

  @HostListener('window:beforeunload')
  onBeforeUnload(): void {
    this.saveService.save(this.gameState.getState());
  }
}
