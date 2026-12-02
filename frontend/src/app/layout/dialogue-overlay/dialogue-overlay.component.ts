import { Component, OnDestroy, computed, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { NPCS_DATA } from '../../data/npcs.data';
import { DialogueNode, DialogueOption, NPCData } from '../../models/dialogue.models';

@Component({
  selector: 'app-dialogue-overlay',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="dialogue-container" *ngIf="activeNpc() && currentNode()">
      <div class="rpg-box dialogue-card">
        <!-- Speaker Badge -->
        <div class="speaker-pill" [style.background-color]="activeNpc()!.color">
          <span class="avatar-icon">{{ currentNode()!.avatarIcon }}</span>
          <span class="speaker-name">{{ currentNode()!.speaker }}</span>
          <span class="speaker-role">• {{ currentNode()!.speakerRole }}</span>
        </div>

        <!-- Close Button -->
        <button type="button" class="close-btn" (click)="close()">✕</button>

        <!-- Dialogue Text -->
        <div class="dialogue-body">
          <p>{{ currentNode()!.text }}</p>
        </div>

        <!-- English Phrase Audio Card -->
        <div class="english-phrase-card" *ngIf="currentNode()!.englishSnippet">
          <span class="phrase-text">🗣️ "{{ currentNode()!.englishSnippet }}"</span>
          <button type="button" class="listen-btn" (click)="listen(currentNode()!.englishSnippet!)">
            <span>🔊 Escuchar</span>
          </button>
        </div>

        <!-- Options / Responses -->
        <div class="options-container">
          <button 
            *ngFor="let opt of currentNode()!.options"
            type="button" 
            class="rpg-btn option-btn"
            (click)="selectOption(opt)">
            <span>➔ {{ opt.text }}</span>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dialogue-container {
      position: absolute;
      bottom: 16px;
      left: 14px;
      right: 14px;
      z-index: 60;
      display: flex;
      flex-direction: column;
    }

    .dialogue-card {
      padding: 18px 18px 14px 18px;
      background-color: #fffbeb;
      border: 4px solid #b45309;
      box-shadow: 0 8px 24px rgba(0,0,0,0.5);
      position: relative;
    }

    .speaker-pill {
      position: absolute;
      top: -18px;
      left: 16px;
      color: #ffffff;
      padding: 4px 14px;
      border-radius: 14px;
      font-size: 12px;
      font-weight: 800;
      border: 2px solid #ffffff;
      box-shadow: 0 3px 6px rgba(0,0,0,0.25);
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .speaker-role {
      opacity: 0.85;
      font-size: 10px;
      font-weight: 600;
    }

    .close-btn {
      position: absolute;
      top: 8px;
      right: 8px;
      background: transparent;
      border: none;
      color: #78350f;
      font-size: 16px;
      font-weight: 900;
      cursor: pointer;
    }

    .dialogue-body {
      margin-top: 10px;
      min-height: 48px;
      font-size: 14px;
      color: #1e293b;
      line-height: 1.5;
      font-weight: 600;

      p {
        margin: 0;
      }

      .cursor {
        color: #f59e0b;
        opacity: 0.8;
      }
    }

    .english-phrase-card {
      margin-top: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background-color: #eff6ff;
      padding: 8px 12px;
      border-radius: 8px;
      border: 1px solid #bfdbfe;

      .phrase-text {
        font-size: 12px;
        font-weight: 700;
        color: #1e40af;
        font-style: italic;
      }

      .listen-btn {
        background: #3b82f6;
        color: white;
        border: none;
        border-radius: 6px;
        padding: 5px 10px;
        cursor: pointer;
        font-size: 11px;
        font-weight: 700;
      }
    }

    .options-container {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 14px;
    }

    .option-btn {
      width: 100%;
      padding: 10px 14px;
      font-size: 13px;
      justify-content: flex-start;
      text-align: left;
    }
  `]
})
export class DialogueOverlayComponent implements OnDestroy {
  private questService = inject(QuestService);
  private speech = inject(SpeechService);
  private audio = inject(AudioSynthesisService);

  public displayedText: string = '';
  public isTyping: boolean = false;
  private timer: any = null;
  private lastRenderedNodeKey: string = '';

  public activeNpc = computed<NPCData | null>(() => {
    const id = this.questService.activeDialogueNpcId();
    return id ? NPCS_DATA[id] : null;
  });

  public currentNode = computed<DialogueNode | null>(() => {
    const npc = this.activeNpc();
    const nodeId = this.questService.activeDialogueNodeId();
    if (npc && nodeId && npc.dialogueTree[nodeId]) {
      return npc.dialogueTree[nodeId];
    }
    return null;
  });

  constructor() {
    effect(() => {
      const node = this.currentNode();
      const npcId = this.questService.activeDialogueNpcId();
      const nodeId = this.questService.activeDialogueNodeId();
      const currentKey = `${npcId}_${nodeId}`;

      if (node && currentKey !== this.lastRenderedNodeKey) {
        this.lastRenderedNodeKey = currentKey;
        this.startTyping(node.text);
      } else if (!node) {
        this.lastRenderedNodeKey = '';
        this.clearTyping();
      }
    });
  }

  private clearTyping(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.displayedText = '';
    this.isTyping = false;
  }

  private startTyping(text: string): void {
    this.clearTyping();
    let index = 0;
    this.displayedText = '';
    this.isTyping = true;

    this.timer = setInterval(() => {
      index++;
      this.displayedText = text.slice(0, index);
      if (index % 4 === 0) {
        this.audio.playDialogueBlip();
      }
      if (index >= text.length) {
        this.isTyping = false;
        clearInterval(this.timer);
        this.timer = null;
      }
    }, 18);
  }

  public listen(snippet: string): void {
    this.speech.speak(snippet);
  }

  public selectOption(opt: DialogueOption): void {
    this.audio.playClick();

    if (opt.action === 'accept_quest') {
      this.questService.advanceQuestTo(1);
      this.questService.suitcasesVisible.set(true);
      this.close();
      this.questService.activeActivityModal.set('activity_1_intro');
      return;
    }

    if (opt.action === 'open_activity_intro') {
      this.questService.advanceQuestTo(3);
      this.close();
      this.questService.activeActivityModal.set('activity_2_intro');
      return;
    }

    if (opt.action === 'open_activity_3') {
      this.questService.advanceQuestTo(4);
      this.close();
      this.questService.activeActivityModal.set('sentence_matching');
      return;
    }

    if (opt.action === 'open_listening_speaking') {
      this.questService.advanceQuestTo(5);
      this.close();
      this.questService.activeActivityModal.set('listening_speaking');
      return;
    }

    if (opt.action === 'close') {
      if (this.questService.activeDialogueNpcId() === 'mateo' && this.questService.activeDialogueNodeId() === 'mateo_reward') {
        this.close();
        this.questService.activeActivityModal.set('module_complete');
        return;
      }
      this.close();
      return;
    }

    if (opt.nextDialogId) {
      if (opt.nextDialogId === 'word_search_intro') {
        this.questService.advanceQuestTo(3);
      }
      this.questService.openDialogue(this.questService.activeDialogueNpcId()!, opt.nextDialogId);
    } else {
      this.close();
    }
  }

  public close(): void {
    this.clearTyping();
    this.questService.closeDialogue();
  }

  ngOnDestroy(): void {
    this.clearTyping();
  }
}
