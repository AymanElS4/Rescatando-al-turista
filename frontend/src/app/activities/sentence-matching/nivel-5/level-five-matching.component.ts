import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LevelHubLevel } from '../../../services/quest.service';
import { HubMatchingBase } from '../../shared/hub-matching.base';

/** Actividad de unir con líneas del Nivel 5; la lógica vive en `HubMatchingBase`. */
@Component({
  selector: 'app-level-five-matching-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './level-five-matching.component.html',
  styleUrl: './level-five-matching.component.scss'
})
export class LevelFiveMatchingModalComponent extends HubMatchingBase {
  readonly level: LevelHubLevel = 5;
}
