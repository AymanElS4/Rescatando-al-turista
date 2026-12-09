import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LevelTwoDialogueLine } from '../../features/game/dialogues/level-two-dialogues';
import { DialogueOverlayComponent } from '../../layout/dialogue-overlay/dialogue-overlay.component';

@Component({
  selector: 'app-level-two-dialogue-panel',
  standalone: true,
  imports: [CommonModule, DialogueOverlayComponent],
  template: `
    <app-dialogue-overlay
      *ngIf="lines.length > 0"
      [lines]="lines"
      [embedded]="true"
      [finishLabel]="finishLabel"
      [allowSkip]="allowSkip"
      (completed)="completed.emit()">
    </app-dialogue-overlay>
  `,
})
export class LevelTwoDialoguePanelComponent {
  @Input() lines: readonly LevelTwoDialogueLine[] = [];
  @Input() finishLabel = 'Continuar';
  @Input() allowSkip = true;
  @Output() completed = new EventEmitter<void>();
}
