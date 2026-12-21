import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';

@Component({
  selector: 'app-activity-intro-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './activity-intro.component.html',
  styleUrl: './activity-intro.component.scss'
  
})
export class ActivityIntroModalComponent {
  private questService = inject(QuestService);
  public activeModal = this.questService.activeActivityModal;

  public closeIntro(): void {
    this.questService.activeActivityModal.set('none');
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  public startSentenceMatching(): void {
    this.questService.advanceQuestTo(3);
    this.questService.airportZone.set('exterior_doors');
    this.questService.activeActivityModal.set('sentence_matching');
  }

  public startWordSearch(): void {
    this.questService.advanceQuestTo(2);
    this.questService.airportZone.set('exterior_taxi');
    this.questService.activeActivityModal.set('word_search');
  }
}
