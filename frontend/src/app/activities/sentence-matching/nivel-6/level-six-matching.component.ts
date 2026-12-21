import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LevelHubLevel } from '../../../services/quest.service';
import { HubMatchingBase } from '../../shared/hub-matching.base';

/** Actividad de unir con líneas del Nivel 6; la lógica vive en `HubMatchingBase`. */
@Component({
  selector: 'app-level-six-matching-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './level-six-matching.component.html',
  styleUrl: './level-six-matching.component.scss'
})
export class LevelSixMatchingModalComponent extends HubMatchingBase {
  readonly level: LevelHubLevel = 6;
}
