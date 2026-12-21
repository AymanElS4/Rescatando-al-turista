import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LevelHubLevel } from '../../../services/quest.service';
import { HubSpeakingBase } from '../../shared/hub-speaking.base';
import { LevelTwoDialoguePanelComponent } from '../../level-two/level-two-dialogue-panel.component';

/** Actividad de speaking del Nivel 6; la lógica vive en `HubSpeakingBase`. */
@Component({
  selector: 'app-level-six-speaking-modal',
  standalone: true,
  imports: [CommonModule, LevelTwoDialoguePanelComponent],
  templateUrl: './level-six-speaking.component.html',
  styleUrl: './level-six-speaking.component.scss'
})
export class LevelSixSpeakingModalComponent extends HubSpeakingBase {
  readonly level: LevelHubLevel = 6;
}
