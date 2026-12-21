import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LevelHubLevel } from '../../../services/quest.service';
import { HubSpeakingBase } from '../../shared/hub-speaking.base';
import { LevelTwoDialoguePanelComponent } from '../../level-two/level-two-dialogue-panel.component';

/** Actividad de speaking del Nivel 5; la lógica vive en `HubSpeakingBase`. */
@Component({
  selector: 'app-level-five-speaking-modal',
  standalone: true,
  imports: [CommonModule, LevelTwoDialoguePanelComponent],
  templateUrl: './level-five-speaking.component.html',
  styleUrl: './level-five-speaking.component.scss'
})
export class LevelFiveSpeakingModalComponent extends HubSpeakingBase {
  readonly level: LevelHubLevel = 5;
}
