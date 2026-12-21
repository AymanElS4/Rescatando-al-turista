import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LevelHubLevel } from '../../../services/quest.service';
import { HubWordSearchBase } from '../../shared/hub-word-search.base';

/** Actividad de sopa de letras del Nivel 5; la lógica vive en `HubWordSearchBase`. */
@Component({
  selector: 'app-level-five-word-search-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './level-five-word-search.html',
  styleUrl: './level-five-word-search.scss'
})
export class LevelFiveWordSearchModalComponent extends HubWordSearchBase {
  readonly level: LevelHubLevel = 5;
}
