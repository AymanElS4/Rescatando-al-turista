import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LevelHubLevel } from '../../../services/quest.service';
import { HubWordSearchBase } from '../../shared/hub-word-search.base';

/** Actividad de sopa de letras del Nivel 3; la lógica vive en `HubWordSearchBase`. */
@Component({
  selector: 'app-level-three-word-search-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './level-three-word-search.html',
  styleUrl: './level-three-word-search.scss'
})
export class LevelThreeWordSearchModalComponent extends HubWordSearchBase {
  readonly level: LevelHubLevel = 3;
}
