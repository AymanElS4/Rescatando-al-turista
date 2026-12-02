import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from './services/game.service';

// Screens
import { MainMenuComponent } from './screens/main-menu/main-menu.component';
import { AvatarCustomizerComponent } from './screens/avatar-customizer/avatar-customizer.component';
import { WorldMapComponent } from './screens/world-map/world-map.component';
import { PhaserGameComponent } from './game/components/phaser-game.component';

// HUD & Modals
import { GameHudComponent } from './layout/game-hud/game-hud.component';
import { DialogueOverlayComponent } from './layout/dialogue-overlay/dialogue-overlay.component';
import { ActivityIntroModalComponent } from './activities/activity-intro/activity-intro.component';
import { WordSearchModalComponent } from './activities/word-search/word-search.component';
import { SentenceMatchingModalComponent } from './activities/sentence-matching/sentence-matching.component';
import { SpeakingModalComponent } from './activities/speaking/speaking.component';
import { ModuleCompleteModalComponent } from './activities/module-complete/module-complete.component';
import { FeedbackModalComponent } from './layout/feedback-modal/feedback-modal.component';
import { PauseModalComponent } from './layout/pause-modal/pause-modal.component';
import { HistoryModalComponent } from './layout/history-modal/history-modal.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    MainMenuComponent,
    AvatarCustomizerComponent,
    WorldMapComponent,
    PhaserGameComponent,
    GameHudComponent,
    DialogueOverlayComponent,
    ActivityIntroModalComponent,
    WordSearchModalComponent,
    SentenceMatchingModalComponent,
    SpeakingModalComponent,
    ModuleCompleteModalComponent,
    FeedbackModalComponent,
    PauseModalComponent,
    HistoryModalComponent
  ],
  template: `
    <div 
      class="device-container"
      [class.device-frame]="settings().phoneFrameView"
      [class.device-fullscreen]="!settings().phoneFrameView">
      
      <!-- Screen View: fill 100% of height and flex container -->
      <app-main-menu *ngIf="screen() === 'main_menu'" style="width: 100%; height: 100%; flex: 1; display: flex; flex-direction: column;"></app-main-menu>
      <app-avatar-customizer *ngIf="screen() === 'customizer'" style="width: 100%; height: 100%; flex: 1; display: flex; flex-direction: column;"></app-avatar-customizer>
      <app-world-map *ngIf="screen() === 'world_map'" style="width: 100%; height: 100%; flex: 1; display: flex; flex-direction: column;"></app-world-map>
      <app-phaser-game *ngIf="screen() === 'town_map'" style="width: 100%; height: 100%; flex: 1; display: flex; flex-direction: column;"></app-phaser-game>

      <!-- Global HUD & Overlays -->
      <app-game-hud></app-game-hud>
      <app-dialogue-overlay></app-dialogue-overlay>
      <app-activity-intro-modal></app-activity-intro-modal>
      <app-word-search-modal></app-word-search-modal>
      <app-sentence-matching-modal></app-sentence-matching-modal>
      <app-speaking-modal></app-speaking-modal>
      <app-module-complete-modal></app-module-complete-modal>
      <app-feedback-modal></app-feedback-modal>
      <app-pause-modal></app-pause-modal>
      <app-history-modal></app-history-modal>
    </div>
  `,
  styles: [`
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
    }
  `]
})
export class AppComponent {
  private gameService = inject(GameService);
  public screen = this.gameService.screen;
  public settings = this.gameService.settings;
}
