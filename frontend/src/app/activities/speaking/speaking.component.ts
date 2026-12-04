import { Component, OnDestroy, computed, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { SPEAKING_LIMA_PHRASES, SPEAKING_CUSCO_PHRASES } from '../../data/activities.data';
import { EXTERIOR_ASSETS } from '../../utils/assets.constants';
import confetti from 'canvas-confetti';

@Component({
  selector: 'app-speaking-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="lvl1-backdrop" *ngIf="isOpen()">
      <div class="lvl1-bg-blur" [style.background-image]="'url(' + bgUrl + ')'"></div>

      <div class="lvl1-shell sp-shell animate-float">
        <!-- Warm Orange Cartoon Banner Header -->
        <div class="lvl1-banner">
          <div class="banner-left">
            <div class="guide-portrait-frame">
              <img [src]="guiaPortrait" alt="Guía" class="guide-mini-avatar" />
            </div>
            <div class="banner-titles">
              <span class="lvl1-banner-pill" [class.cusco-pill]="isCuscoStage()">
                {{ isCuscoStage() ? 'ACTIVIDAD 4 (PARTE 2) • CUSCO FRÍO' : 'ACTIVIDAD 4 (PARTE 1) • LIMA CÁLIDA' }}
              </span>
              <h3>Speaking • Tú eres el Guía</h3>
            </div>
          </div>
          <button type="button" class="lvl1-close-btn" (click)="close()" title="Cerrar">✕</button>
        </div>

        <div class="lvl1-body sp-body">
          <!-- Step Progress Pills -->
          <div class="progress-header">
            <span class="step-counter">Frase {{ currentIndex + 1 }} de {{ phrases().length }}</span>
            <div class="steps-row">
              <span
                *ngFor="let p of phrases(); let i = index"
                class="step-pill"
                [class.active]="currentIndex === i"
                [class.done]="i < currentIndex">
              </span>
            </div>
          </div>

          <!-- Centered Phrase Card -->
          <div class="phrase-card">
            <span class="phrase-context">{{ currentPhrase.context }}</span>
            <h2 class="phrase-en">"{{ currentPhrase.en }}"</h2>
            <div class="phrase-meta">
              <span class="phrase-phonetic">[{{ currentPhrase.phonetic }}]</span>
              <span class="phrase-es">{{ currentPhrase.es }}</span>
            </div>

            <button type="button" class="listen-pill-btn" (click)="listen()">
              <span>🔊 Escuchar Modelo</span>
            </button>
          </div>

          <!-- Mic Practice Trigger -->
          <div class="speaking-area">
            <button
              type="button"
              class="mic-cartoon-btn"
              [class.recording]="isRecording"
              (click)="toggleRecord()">
              <span class="mic-icon">{{ isRecording ? '🎙️' : '🎤' }}</span>
              <span class="mic-label">
                {{ isRecording ? 'Escuchando tu voz...' : 'Tocar para Hablar (Guía)' }}
              </span>
              <span class="wave-bars" *ngIf="isRecording" aria-hidden="true">
                <i></i><i></i><i></i><i></i>
              </span>
            </button>
            <span class="recording-hint" *ngIf="isRecording">
              ¡Pronuncia la recomendación claramente en inglés!
            </span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .sp-shell {
      max-width: 500px;
    }

    .banner-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .guide-portrait-frame {
      width: 50px;
      height: 50px;
      border-radius: 16px;
      border: 3px solid #f5dfc0;
      background: #ffffff;
      overflow: hidden;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 3px 8px rgba(124, 45, 18, 0.25);

      .guide-mini-avatar {
        width: 92%;
        height: 92%;
        object-fit: contain;
        object-position: bottom center;
      }
    }

    .banner-titles {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 3px;
    }

    .cusco-pill {
      background: rgba(2, 132, 199, 0.78);
    }

    .sp-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .progress-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .step-counter {
      font-size: 11px;
      font-weight: 900;
      color: #9a3412;
      background: #ffedd5;
      border: 1.5px solid #fed7aa;
      border-radius: 999px;
      padding: 2px 10px;
    }

    .steps-row {
      display: flex;
      align-items: center;
      gap: 6px;

      .step-pill {
        width: 18px;
        height: 8px;
        border-radius: 999px;
        background: #e2e8f0;
        transition: all 0.15s ease;

        &.active {
          width: 28px;
          background: #f97316;
        }

        &.done {
          background: #22c55e;
        }
      }
    }

    .phrase-card {
      background: #ffffff;
      border: 3px solid #f5dfc0;
      border-bottom: 5px solid #e7cba3;
      border-radius: 22px;
      padding: 16px 16px 14px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 8px;

      .phrase-context {
        font-size: 10.5px;
        font-weight: 900;
        color: #0284c7;
        background: #e0f2fe;
        border: 1.5px solid #bae6fd;
        border-radius: 999px;
        padding: 2px 10px;
        text-transform: uppercase;
      }

      .phrase-en {
        font-size: 19px;
        font-weight: 900;
        color: #1e293b;
        margin: 2px 0 0;
        line-height: 1.25;
      }

      .phrase-meta {
        display: flex;
        flex-direction: column;
        gap: 3px;
        align-items: center;
      }

      .phrase-phonetic {
        font-size: 12px;
        font-weight: 700;
        color: #9a3412;
        background: #fff7ed;
        border: 1.5px solid #fed7aa;
        border-radius: 10px;
        padding: 2px 10px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      }

      .phrase-es {
        font-size: 12.5px;
        font-weight: 600;
        color: #475569;
        font-style: italic;
      }
    }

    .listen-pill-btn {
      margin-top: 2px;
      background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
      border: 3px solid #e0f2fe;
      box-shadow: 0 3px 0 #0369a1;
      color: #ffffff;
      padding: 7px 18px;
      border-radius: 999px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 900;
      cursor: pointer;
      transition: transform 0.12s ease;

      &:hover {
        transform: translateY(-1px);
      }
    }

    .speaking-area {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .mic-cartoon-btn {
      width: 100%;
      padding: 13px 18px;
      border-radius: 999px;
      background: linear-gradient(180deg, #fbbf24 0%, #f59e0b 45%, #f97316 100%);
      border: 4px solid #f5dfc0;
      box-shadow: 0 4px 0 #c2410c, 0 8px 18px rgba(15, 23, 42, 0.22);
      color: #ffffff;
      text-shadow: 0 1px 2px rgba(124, 45, 18, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      font-family: inherit;
      font-weight: 900;
      font-size: 15px;
      cursor: pointer;
      transition: transform 0.12s ease;

      &:hover:not(.recording) {
        transform: translateY(-2px);
      }

      &.recording {
        background: linear-gradient(180deg, #f87171 0%, #dc2626 100%);
        box-shadow: 0 4px 0 #991b1b, 0 8px 18px rgba(220, 38, 38, 0.35);
        animation: pulseRecord 0.9s infinite alternate;
      }

      .mic-icon {
        font-size: 20px;
      }
    }

    .wave-bars {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      height: 16px;

      i {
        display: block;
        width: 3px;
        height: 8px;
        border-radius: 999px;
        background: #ffffff;
        animation: waveBounce 0.55s ease-in-out infinite alternate;

        &:nth-child(2) { animation-delay: 0.12s; }
        &:nth-child(3) { animation-delay: 0.24s; }
        &:nth-child(4) { animation-delay: 0.36s; }
      }
    }

    @keyframes waveBounce {
      0% { height: 5px; }
      100% { height: 16px; }
    }

    @keyframes pulseRecord {
      0% { transform: scale(1); }
      100% { transform: scale(1.02); }
    }

    .recording-hint {
      font-size: 11.5px;
      color: #dc2626;
      font-weight: 800;
      text-align: center;
    }
  `]
})
export class SpeakingModalComponent implements OnDestroy {
  private questService = inject(QuestService);
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private speech = inject(SpeechService);
  private audio = inject(AudioSynthesisService);

  public activeModal = this.questService.activeActivityModal;
  public guiaPortrait = EXTERIOR_ASSETS.guiaPortrait;
  public bgUrl = EXTERIOR_ASSETS.taxiBg;

  public isCuscoStage = computed(() => this.activeModal() === 'listening_speaking_cusco');
  public isOpen = computed(() =>
    this.activeModal() === 'listening_speaking' ||
    this.activeModal() === 'listening_speaking_cusco'
  );
  public phrases = computed(() =>
    this.isCuscoStage() ? SPEAKING_CUSCO_PHRASES : SPEAKING_LIMA_PHRASES
  );

  public currentIndex: number = 0;
  public isRecording: boolean = false;
  private recordTimer: ReturnType<typeof setTimeout> | null = null;
  private sessionAttempts: number = 1;

  constructor() {
    effect(() => {
      const modal = this.activeModal();
      if (modal === 'listening_speaking' || modal === 'listening_speaking_cusco') {
        this.currentIndex = 0;
        this.isRecording = false;
      }
    });
  }

  get currentPhrase() {
    const list = this.phrases();
    return list[Math.min(this.currentIndex, list.length - 1)];
  }

  public listen(): void {
    this.audio.playClick();
    this.speech.speak(this.currentPhrase.en);
  }

  public toggleRecord(): void {
    if (this.isRecording) return;
    this.audio.playPop();
    this.isRecording = true;

    this.recordTimer = setTimeout(() => {
      this.recordTimer = null;
      this.isRecording = false;
      this.onPhrasePassed();
    }, 1500);
  }

  private onPhrasePassed(): void {
    this.audio.playSuccess();
    try {
      confetti({ particleCount: 45, spread: 50 });
    } catch {}

    const list = this.phrases();
    if (this.currentIndex < list.length - 1) {
      this.currentIndex++;
      this.listen();
      return;
    }

    if (!this.isCuscoStage()) {
      this.currentIndex = 0;
      this.questService.activeActivityModal.set('none');
      this.questService.openDialogue('john', 'act4_cusco_1');
      return;
    }

    const attempts = this.sessionAttempts;
    const wasLevelCompleted = this.questService.quest().status === 'completed';
    const firstCompletion = !this.questService.quest().steps[6]?.isCompleted;
    if (firstCompletion) {
      this.playerService.addXp(200);
    }

    const grade = this.gameService.recordActivityGrade({
      levelId: 1,
      activityType: 'listening_speaking',
      title: 'Actividad 4: Ropa y Clima (Speaking)',
      attempts,
      notes: `Recomendaciones para Lima y Cusco completadas en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}.`,
    });

    if (!wasLevelCompleted) {
      this.questService.advanceQuestTo(7);
    }

    this.gameService.showFeedback({
      title: `¡PRONUNCIACIÓN PERFECTA! • Nota: ${grade.score}/${grade.maxScore} (${grade.label})`,
      message: `¡Recomendaste la ropa ideal para Lima y Cusco en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}!`,
      isSuccess: true,
      tip: wasLevelCompleted
        ? 'Actividad rejugada. Tu nota fue actualizada en la Bitácora.'
        : 'Ahora regresa al plano general y espera el taxi junto al turista.',
      onContinue: () => {
        this.currentIndex = 0;
        this.sessionAttempts = 1;
        this.isRecording = false;
        this.questService.activeActivityModal.set('none');
        this.questService.cameraShot.set('general');
        if (!wasLevelCompleted) {
          this.questService.openDialogue('john', 'act4_end_1');
        }
      }
    });
  }

  public close(): void {
    if (this.recordTimer) {
      clearTimeout(this.recordTimer);
      this.recordTimer = null;
    }
    this.isRecording = false;
    this.sessionAttempts++;
    this.questService.activeActivityModal.set('none');
  }

  ngOnDestroy(): void {
    if (this.recordTimer) {
      clearTimeout(this.recordTimer);
      this.recordTimer = null;
    }
  }
}
