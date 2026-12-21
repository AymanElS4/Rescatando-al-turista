import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LevelHubLevel } from '../../../services/quest.service';
import { HubMatchingBase } from '../../shared/hub-matching.base';

/** Actividad de unir con líneas del Nivel 3; la lógica vive en `HubMatchingBase`. */
/** Actividad de unir con líneas del Nivel 3; la lógica vive en `HubMatchingBase`. */
@Component({
  selector: 'app-level-three-matching-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './level-three-matching.component.html',
  styleUrl: './level-three-matching.component.scss'
})
export class LevelThreeMatchingModalComponent extends HubMatchingBase {
  readonly level: LevelHubLevel = 3;
}
