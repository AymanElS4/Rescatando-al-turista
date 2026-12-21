import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LevelHubLevel } from '../../../services/quest.service';
import { HubSpeakingBase } from '../../shared/hub-speaking.base';
import { LevelTwoDialoguePanelComponent } from '../../level-two/level-two-dialogue-panel.component';

/** Actividad de speaking del Nivel 3; la lógica vive en `HubSpeakingBase`. */
@Component({
  selector: 'app-level-three-speaking-modal',
  standalone: true,
  imports: [CommonModule, LevelTwoDialoguePanelComponent],
  templateUrl: './level-three-speaking.component.html',
  styleUrl: './level-three-speaking.component.scss'
})
export class LevelThreeSpeakingModalComponent extends HubSpeakingBase {
  readonly level: LevelHubLevel = 3;
}
