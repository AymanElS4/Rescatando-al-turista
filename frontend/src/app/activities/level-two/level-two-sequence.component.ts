import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, signal } from '@angular/core';
import { LevelTwoActivityStart } from '../../services/quest.service';
import { LevelTwoPassportModalComponent } from './level-two-passport.component';
import { LevelTwoTravelersMatchingModalComponent } from './level-two-travelers-matching.component';
import { LevelTwoWordSearchModalComponent } from './level-two-word-search.component';

type LevelTwoActivity = 'none' | 'passport' | 'travelers' | 'word_search';

@Component({
  selector: 'app-level-two-sequence',
  standalone: true,
  imports: [
    LevelTwoPassportModalComponent,
    LevelTwoTravelersMatchingModalComponent,
    LevelTwoWordSearchModalComponent,
  ],
  template: `
    <app-level-two-passport-modal
      [open]="open && activeActivity() === 'passport'"
      (closed)="close()"
      (completedActivity)="advanceTo('travelers')">
    </app-level-two-passport-modal>

    <app-level-two-travelers-matching-modal
      [open]="open && activeActivity() === 'travelers'"
      (closed)="close()"
      (completedActivity)="advanceTo('word_search')">
    </app-level-two-travelers-matching-modal>

    <app-level-two-word-search-modal
      [open]="open && activeActivity() === 'word_search'"
      (closed)="close()"
      (completedActivity)="finish()">
    </app-level-two-word-search-modal>
  `,
})
export class LevelTwoSequenceComponent implements OnChanges {
  @Input() open = false;
  @Input() startAt: LevelTwoActivityStart = 'passport';
  @Output() closed = new EventEmitter<void>();

  readonly activeActivity = signal<LevelTwoActivity>('none');

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] || changes['startAt']) {
      this.activeActivity.set(this.open ? this.startAt : 'none');
    }
  }

  advanceTo(activity: Exclude<LevelTwoActivity, 'none'>): void {
    this.activeActivity.set(activity);
  }

  close(): void {
    this.activeActivity.set('none');
    this.closed.emit();
  }

  finish(): void {
    this.close();
  }
}
