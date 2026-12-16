import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  computed,
  effect,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { GameService } from '../../services/game.service';
import { GameApiService } from '../../services/game-api.service';
import { NPCS_DATA } from '../../data/npcs.data';
import { DialogueNode, DialogueOption, NPCData } from '../../models/dialogue.models';
import { EXTERIOR_ASSETS, LEVEL_TWO_ASSETS } from '../../utils/assets.constants';
import type { LevelTwoDialogueLine } from '../../features/game/dialogues/level-two-dialogues';

@Component({
  selector: 'app-dialogue-overlay',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="charla-backdrop" [class.embedded-dialogue]="embedded" *ngIf="hasDialogue()">
      <div class="charla-stage">
        <!-- Left Portrait Card (matches guiacharla.png & fueradeaueropuertocharla2.png) -->
        <div class="portrait-card">
          <img
            *ngIf="currentPortraitSrc() as portrait; else portraitInitials"
            class="portrait-img"
            [class.portrait-tourist]="isCloseCropTouristPortrait()"
            [src]="portrait"
            [alt]="currentSpeaker()"
          />
          <ng-template #portraitInitials>
            <span class="portrait-initials" aria-hidden="true">{{ currentInitials() }}</span>
          </ng-template>
          <span class="speaker-tag" [class.is-guide]="isGuideSpeaker()">
            {{ currentSpeaker() }}
          </span>
        </div>

        <!-- Orange Gradient Speech Box -->
        <div class="speech-box">
          <!-- Close button -->
          <button
            type="button"
            class="close-btn"
            title="Cerrar"
            *ngIf="!isManualDialogue() || allowCurrentSkip()"
            (click)="isManualDialogue() ? skipManual() : close()"
          >
            ✕
          </button>

          <!-- Centered Speaker Audio Button -->
          <button
            type="button"
            class="audio-speaker-btn"
            title="Escuchar audio en inglés"
            (click)="listen(currentText())"
          >
            <svg viewBox="0 0 24 24" class="speaker-svg" aria-hidden="true">
              <path
                fill="currentColor"
                d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"
              />
            </svg>
          </button>

          <!-- Dialogue Text -->
          <div class="speech-content">
            <p class="speech-text">{{ currentText() }}</p>
          </div>

          <!-- Single-option Next Arrow (▶) matching mockup -->
          <button
            *ngIf="isManualDialogue() || currentNode()?.options?.length === 1"
            type="button"
            class="next-arrow-btn"
            [title]="isManualDialogue() ? (isLastManualLine() ? currentFinishLabel() : 'Continuar') : currentNode()!.options[0].text"
            (click)="isManualDialogue() ? advanceManual() : selectOption(currentNode()!.options[0])"
          >
            <svg viewBox="0 0 24 24" class="arrow-svg" aria-hidden="true">
              <path fill="currentColor" d="M8 5v14l11-7z" />
            </svg>
          </button>

          <!-- Multi-option fallback -->
          <div class="multi-options" *ngIf="!isManualDialogue() && currentNode() && currentNode()!.options.length > 1">
            <button
              *ngFor="let opt of currentNode()!.options"
              type="button"
              class="choice-pill"
              (click)="selectOption(opt)"
            >
              ➔ {{ opt.text }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .charla-backdrop {
      position: absolute;
      inset: 0;
      z-index: 65;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 14px 20px 16px;
      pointer-events: auto;
      background: linear-gradient(180deg, rgba(15, 23, 42, 0) 45%, rgba(15, 23, 42, 0.32) 100%);
    }

    .charla-backdrop.embedded-dialogue {
      position: relative;
      inset: auto;
      z-index: 1;
      padding: 8px 0 12px;
      background: none;
    }

    .embedded-dialogue .portrait-card {
      width: clamp(90px, 18vw, 140px);
      margin: 0 -28px 24px 0;
    }

    .charla-stage {
      position: relative;
      width: 100%;
      max-width: 820px;
      display: flex;
      align-items: flex-end;
    }

    .portrait-card {
      position: relative;
      z-index: 3;
      width: clamp(110px, 21vw, 190px);
      aspect-ratio: 4 / 4.4;
      background: #ffffff;
      border: 5px solid #f5dfc0;
      border-radius: 28px;
      box-shadow: 0 10px 26px rgba(15, 23, 42, 0.35);
      overflow: hidden;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      flex-shrink: 0;
      margin-bottom: 42px;
      margin-right: -42px;
    }

    .portrait-img {
      width: 92%;
      height: 92%;
      object-fit: contain;
      object-position: bottom center;
      display: block;

      &.portrait-tourist {
        width: 120%;
        height: 112%;
        object-position: center 22%;
      }
    }

    .portrait-initials {
      display: grid;
      width: 100%;
      height: 100%;
      place-items: center;
      color: #9a3412;
      font-size: clamp(42px, 8vw, 72px);
      font-weight: 900;
    }

    .speaker-tag {
      position: absolute;
      bottom: 6px;
      left: 50%;
      transform: translateX(-50%);
      background: #ea580c;
      color: #ffffff;
      font-family: 'Outfit', sans-serif;
      font-size: 11px;
      font-weight: 800;
      padding: 2px 10px;
      border-radius: 999px;
      border: 2px solid #ffffff;
      white-space: nowrap;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);

      &.is-guide {
        background: #0284c7;
      }
    }

    .speech-box {
      position: relative;
      z-index: 2;
      flex: 1;
      min-height: 122px;
      padding: 36px 56px 18px 60px;
      border-radius: 36px;
      border: 5px solid #f5dfc0;
      background: linear-gradient(95deg, #fbbf24 0%, #f59e0b 48%, #f97316 100%);
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.42);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .close-btn {
      position: absolute;
      top: 10px;
      right: 16px;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 1.5px solid rgba(255, 255, 255, 0.75);
      background: rgba(124, 45, 18, 0.35);
      color: #ffffff;
      font-size: 12px;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .audio-speaker-btn {
      position: absolute;
      top: 8px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(255, 255, 255, 0.16);
      border: 2px solid rgba(255, 255, 255, 0.65);
      color: #ffffff;
      border-radius: 999px;
      width: 40px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.12s ease, background 0.12s ease;

      &:hover {
        transform: translateX(-50%) scale(1.08);
        background: rgba(255, 255, 255, 0.28);
      }

      .speaker-svg {
        width: 20px;
        height: 20px;
      }
    }

    .speech-content {
      width: 100%;
      text-align: center;
    }

    .speech-text {
      margin: 0;
      color: #ffffff;
      font-family: 'Outfit', sans-serif;
      font-size: clamp(14px, 2vw, 18px);
      font-weight: 800;
      line-height: 1.38;
      text-shadow: 0 2px 4px rgba(124, 45, 18, 0.45);
    }

    .next-arrow-btn {
      position: absolute;
      right: 14px;
      bottom: 14px;
      width: 42px;
      height: 42px;
      border-radius: 14px;
      border: 2px solid rgba(255, 255, 255, 0.85);
      background: rgba(255, 255, 255, 0.2);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.12s ease, background 0.12s ease;

      &:hover {
        transform: scale(1.08);
        background: rgba(255, 255, 255, 0.35);
      }

      .arrow-svg {
        width: 28px;
        height: 28px;
      }
    }

    .multi-options {
      margin-top: 10px;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: center;
    }

    .choice-pill {
      background: #ffffff;
      color: #9a3412;
      border: 2px solid #fed7aa;
      border-radius: 12px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 800;
      cursor: pointer;
    }

    @media (max-width: 600px) {
      .charla-backdrop {
        padding: 10px 10px 16px;
      }

      .portrait-card {
        width: 92px;
        margin-bottom: 24px;
        margin-right: -24px;
        border-radius: 20px;
        border-width: 4px;
      }

      .speech-box {
        padding: 34px 44px 16px 34px;
        border-radius: 24px;
        border-width: 4px;
        min-height: 104px;
      }
    }

    :host-context(.adventure-page--phone-frame) {
      .charla-backdrop {
        padding: 10px 10px 16px;
      }

      .portrait-card {
        width: 92px;
        margin-bottom: 24px;
        margin-right: -24px;
        border-radius: 20px;
        border-width: 4px;
      }

      .speech-box {
        padding: 34px 44px 16px 34px;
        border-radius: 24px;
        border-width: 4px;
        min-height: 104px;
      }
    }
  `]
})
export class DialogueOverlayComponent implements OnChanges, OnDestroy {
  private questService = inject(QuestService);
  private speech = inject(SpeechService);
  private audio = inject(AudioSynthesisService);
  private gameService = inject(GameService);
  private gameApi = inject(GameApiService);

  private lastRenderedNodeKey = '';
  private lastLevelTwoDialogueLines: readonly LevelTwoDialogueLine[] | null = null;
  private manualLineIndex = 0;

  @Input() lines: readonly LevelTwoDialogueLine[] | null = null;
  @Input() embedded = false;
  @Input() finishLabel = 'Continuar';
  @Input() allowSkip = true;
  @Output() completed = new EventEmitter<void>();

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

  public portraitSrc = computed<string>(() => {
    const node = this.currentNode();
    if (node?.speakerType === 'tourist') {
      return EXTERIOR_ASSETS.turistaPortrait;
    }
    return EXTERIOR_ASSETS.guiaPortrait;
  });

  public activeManualLines(): readonly LevelTwoDialogueLine[] {
    return this.lines ?? this.questService.activeLevelTwoDialogue()?.lines ?? [];
  }

  public isManualDialogue(): boolean {
    return this.lines !== null || this.questService.activeLevelTwoDialogue() !== null;
  }

  public allowCurrentSkip(): boolean {
    if (this.lines !== null) {
      return this.allowSkip;
    }
    return this.questService.activeLevelTwoDialogue()?.allowSkip ?? true;
  }

  public currentFinishLabel(): string {
    if (this.lines !== null) {
      return this.finishLabel;
    }
    return this.questService.activeLevelTwoDialogue()?.finishLabel ?? this.finishLabel;
  }

  public manualLine(): LevelTwoDialogueLine | null {
    return this.activeManualLines()[this.manualLineIndex] ?? null;
  }

  public hasDialogue(): boolean {
    return Boolean(this.manualLine() || (this.activeNpc() && this.currentNode()));
  }

  public currentSpeaker(): string {
    return this.manualLine()?.speaker ?? this.currentNode()?.speaker ?? '';
  }

  public currentText(): string {
    return this.manualLine()?.text ?? this.currentNode()?.text ?? '';
  }

  public currentPortraitSrc(): string {
    const line = this.manualLine();
    if (line) {
      if (line.portraitUrl) {
        return line.portraitUrl;
      }
      const speaker = line.speaker.trim();
      if (speaker === 'Turista' || speaker === 'Tom') {
        return EXTERIOR_ASSETS.turistaPortrait;
      }
      if (speaker === 'Guía' || speaker === 'Guia') {
        return EXTERIOR_ASSETS.guiaPortrait;
      }
      if (speaker === 'Recepcionista') {
        return LEVEL_TWO_ASSETS.sprites.receptionistHotel;
      }
      if (speaker === 'Leo') {
        return LEVEL_TWO_ASSETS.tourists.leo;
      }
      if (speaker === 'Ema' || speaker === 'Emma') {
        return LEVEL_TWO_ASSETS.tourists.emma;
      }
      if (speaker === 'Daniel') {
        return LEVEL_TWO_ASSETS.tourists.daniel;
      }
      if (speaker === 'Sophie') {
        return LEVEL_TWO_ASSETS.tourists.sophie;
      }
      if (speaker === 'Mateo') {
        return LEVEL_TWO_ASSETS.tourists.mateo;
      }
      return '';
    }
    return this.portraitSrc();
  }

  public isCloseCropTouristPortrait(): boolean {
    return this.currentPortraitSrc() === EXTERIOR_ASSETS.turistaPortrait;
  }

  public currentInitials(): string {
    const line = this.manualLine();
    return line?.initials ?? this.currentSpeaker().charAt(0);
  }

  public isTouristSpeaker(): boolean {
    const line = this.manualLine();
    return line
      ? !this.isGuideSpeaker()
      : this.currentNode()?.speakerType === 'tourist';
  }

  public isGuideSpeaker(): boolean {
    const line = this.manualLine();
    if (line) {
      const speaker = line.speaker.trim();
      return speaker === 'Guía' || speaker === 'Guia';
    }
    return this.currentNode()?.speakerType === 'guide';
  }

  public isLastManualLine(): boolean {
    return this.manualLineIndex >= this.activeManualLines().length - 1;
  }

  constructor() {
    effect(() => {
      const cfg = this.questService.activeLevelTwoDialogue();
      if (this.lines === null && cfg?.lines?.length) {
        if (cfg.lines !== this.lastLevelTwoDialogueLines) {
          this.lastLevelTwoDialogueLines = cfg.lines;
          this.manualLineIndex = 0;
          this.speakManualLine();
        }
      } else {
        this.lastLevelTwoDialogueLines = null;
      }
    });

    effect(() => {
      const node = this.currentNode();
      const npcId = this.questService.activeDialogueNpcId();
      const nodeId = this.questService.activeDialogueNodeId();
      const currentKey = `${npcId}_${nodeId}`;

      if (node && currentKey !== this.lastRenderedNodeKey) {
        this.lastRenderedNodeKey = currentKey;
        this.audio.playDialogueBlip();
        if (this.gameService.settings().soundEnabled) {
          this.speech.speakWithOwner(this, node.englishSnippet || node.text);
        }
      } else if (!node) {
        this.lastRenderedNodeKey = '';
        if (!this.manualLine()) {
          this.speech.cancel(this);
        }
      }
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['lines'] && this.lines?.length) {
      this.manualLineIndex = 0;
      this.speakManualLine();
    } else if (changes['lines']) {
      this.speech.cancel(this);
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (this.isManualDialogue() && this.allowCurrentSkip()) {
      event.stopPropagation();
      this.skipManual();
    }
  }

  public listen(snippet: string): void {
    this.speech.speakWithOwner(this, snippet);
  }

  public advanceManual(): void {
    if (!this.manualLine()) return;
    this.audio.playClick();
    if (!this.isLastManualLine()) {
      this.manualLineIndex++;
      this.speakManualLine();
      return;
    }
    if (this.lines !== null) {
      this.completed.emit();
      return;
    }
    const active = this.questService.activeLevelTwoDialogue();
    this.questService.activeLevelTwoDialogue.set(null);
    active?.onComplete?.();
  }

  public skipManual(): void {
    this.audio.playClick();
    if (this.lines !== null) {
      this.completed.emit();
      return;
    }
    this.questService.closeLevelTwoDialogue();
  }

  public selectOption(opt: DialogueOption): void {
    this.audio.playClick();

    switch (opt.action) {
      case 'accept_quest':
        this.questService.advanceQuestTo(1);
        this.questService.hasFoundBackpack.set(false);
        this.questService.suitcasesVisible.set(true);
        this.close();
        return;

      case 'go_to_word_search':
        this.questService.advanceQuestTo(2);
        this.questService.airportZone.set('exterior_taxi');
        this.questService.cameraShot.set('general');
        this.close();
        return;

      case 'go_to_exterior_doors':
        this.questService.advanceQuestTo(3);
        this.questService.airportZone.set('exterior_doors');
        this.questService.cameraShot.set('general');
        this.questService.openDialogue('john', 'act2_start');
        return;

      case 'open_family_matching':
        this.questService.advanceQuestTo(3);
        this.questService.airportZone.set('exterior_doors');
        this.questService.cameraShot.set('general');
        this.close();
        this.questService.activeActivityModal.set('activity_3_intro');
        return;

      case 'open_word_search':
        this.questService.advanceQuestTo(2);
        this.questService.airportZone.set('exterior_taxi');
        this.close();
        this.questService.activeActivityModal.set('word_search');
        return;

      case 'open_speaking_lima':
        this.questService.advanceQuestTo(4);
        this.questService.airportZone.set('exterior_taxi');
        this.close();
        if (this.hasCompletedFirstOralExercise()) {
          this.questService.openDialogue('john', 'act4_cusco_1');
          return;
        }
        this.questService.activeActivityModal.set('listening_speaking');
        return;

      case 'open_speaking_cusco':
        this.questService.airportZone.set('exterior_taxi');
        this.close();
        this.questService.activeActivityModal.set('listening_speaking_cusco');
        return;

      case 'park_taxi':
        this.questService.advanceQuestTo(5);
        this.questService.airportZone.set('exterior_taxi');
        this.questService.cameraShot.set('general');
        this.questService.pendingTaxiAnimation.set(true);
        this.close();
        return;

      case 'complete_level_1':
        this.close();
        this.questService.activeActivityModal.set('module_complete');
        return;

      case 'close':
        this.close();
        return;
    }

    if (opt.nextDialogId) {
      this.questService.openDialogue(this.questService.activeDialogueNpcId()!, opt.nextDialogId);
    } else {
      this.close();
    }
  }

  public close(): void {
    this.questService.closeDialogue();
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  private hasCompletedFirstOralExercise(): boolean {
    const firstOralExercise = this.gameApi.level()?.ejercicios
      .filter((exercise) => exercise.tipo === 'ORAL' && exercise.obligatorio)
      .sort((left, right) => left.orden - right.orden)[0];
    if (!firstOralExercise) return false;

    const resetAtValue = this.gameApi.progress()?.fecha_reinicio;
    const resetAt = resetAtValue ? Date.parse(resetAtValue) : 0;
    return this.gameApi.attempts().some((attempt) =>
      attempt.ejercicio === firstOralExercise.ejercicio_id &&
      attempt.completado &&
      (!resetAt || Date.parse(attempt.fecha_hora) > resetAt),
    );
  }

  private speakManualLine(): void {
    const line = this.manualLine();
    if (!line) return;
    this.audio.playDialogueBlip();
    if (this.gameService.settings().soundEnabled) {
      this.speech.speakWithOwner(this, line.text);
    }
  }

  ngOnDestroy(): void {
    this.speech.cancel(this);
  }
}
