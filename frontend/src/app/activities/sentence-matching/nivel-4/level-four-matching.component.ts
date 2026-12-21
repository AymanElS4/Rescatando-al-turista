import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LevelHubLevel } from '../../../services/quest.service';
import { HubMatchingBase } from '../../shared/hub-matching.base';

/** Actividad de unir con líneas del Nivel 4; la lógica vive en `HubMatchingBase`. */
@Component({
  selector: 'app-level-four-matching-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './level-four-matching.component.html',
  styleUrl: './level-four-matching.component.scss'
})
export class LevelFourMatchingModalComponent extends HubMatchingBase {
  readonly level: LevelHubLevel = 4;
}
