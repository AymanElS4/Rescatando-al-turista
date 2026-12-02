import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuestService } from '../../services/quest.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { SpeechService } from '../../services/speech.service';
import { SPEAKING_PHRASES } from '../../data/activities.data';
import confetti from 'canvas-confetti';

@Component({
  selector: 'app-speaking-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-backdrop" *ngIf="activeModal() === 'listening_speaking'">
      <div class="modal-box rpg-box animate-float">
        <!-- Header -->
        <div class="modal-header">
          <div>
            <span class="badge">Actividad 4 • Expresión Oral</span>
            <h3>Speaking & Listening</h3>
          </div>
          <button type="button" class="close-x" (click)="close()">✕</button>
        </div>

        <!-- Current Phrase Card -->
        <div class="phrase-card">
          <span class="phrase-context">{{ currentPhrase.context }}</span>
          <h2 class="phrase-en">"{{ currentPhrase.en }}"</h2>
          <span class="phrase-phonetic">[{{ currentPhrase.phonetic }}]</span>
          <span class="phrase-es">{{ currentPhrase.es }}</span>

          <div class="audio-actions">
            <button type="button" class="listen-btn" (click)="listen()">
              <span>🔊 Escuchar Modelo</span>
            </button>
          </div>
        </div>

        <!-- Mic Simulation / Speak Trigger -->
        <div class="speaking-area">
          <button 
            type="button" 
            class="mic-btn"
            [class.recording]="isRecording"
            (click)="toggleRecord()">
            <span class="mic-icon">🎙️</span>
            <span class="mic-label">{{ isRecording ? 'Escuchando tu voz...' : 'Tocar para Practicar' }}</span>
          </button>
          <span class="recording-hint" *ngIf="isRecording">¡Pronuncia la frase claramente!</span>
        </div>

        <!-- Pagination / Steps -->
        <div class="steps-row">
          <span 
            *ngFor="let p of phrases; let i = index"
            class="step-dot"
            [class.active]="currentIndex === i"
            [class.done]="i < currentIndex">
          </span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(15, 23, 42, 0.88);
      backdrop-filter: blur(5px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 160;
      padding: 16px;
    }

    .modal-box {
      width: 100%;
      max-width: 420px;
      padding: 20px;
      background: #fffbeb;
      border: 4px solid #b45309;
      display: flex;
      flex-direction: column;
      gap: 16px;
      box-shadow: 0 12px 32px rgba(0,0,0,0.6);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #fde68a;
      padding-bottom: 8px;

      .badge {
        font-size: 10px;
        font-weight: 900;
        background-color: #fed7aa;
        color: #9a3412;
        padding: 2px 8px;
        border-radius: 8px;
      }

      h3 {
        font-size: 16px;
        font-weight: 900;
        color: #78350f;
        margin: 4px 0 0 0;
      }
    }

    .close-x {
      background: #fef3c7;
      border: 2px solid #b45309;
      border-radius: 8px;
      padding: 4px 8px;
      cursor: pointer;
      font-weight: 800;
      font-size: 12px;
    }

    .phrase-card {
      background: #ffffff;
      border: 2px solid #cbd5e1;
      border-radius: 12px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 6px;

      .phrase-context {
        font-size: 10px;
        font-weight: 800;
        color: #3b82f6;
        text-transform: uppercase;
      }

      .phrase-en {
        font-size: 16px;
        font-weight: 900;
        color: #1e293b;
        margin: 0;
      }

      .phrase-phonetic {
        font-size: 11px;
        color: #64748b;
        font-family: monospace;
      }

      .phrase-es {
        font-size: 12px;
        color: #475569;
        font-style: italic;
      }

      .audio-actions {
        margin-top: 8px;
      }

      .listen-btn {
        background: #eff6ff;
        border: 1px solid #3b82f6;
        color: #1d4ed8;
        padding: 6px 14px;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
    }

    .speaking-area {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .mic-btn {
      width: 100%;
      padding: 14px;
      border-radius: 14px;
      background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
      border: 3px solid #0369a1;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      font-weight: 900;
      font-size: 14px;
      cursor: pointer;
      box-shadow: 0 4px 10px rgba(0,0,0,0.2);

      &.recording {
        background: linear-gradient(180deg, #ef4444 0%, #b91c1c 100%);
        border-color: #7f1d1d;
        animation: pulseRecord 1s infinite alternate;
      }

      .mic-icon {
        font-size: 20px;
      }
    }

    @keyframes pulseRecord {
      0% { transform: scale(1); }
      100% { transform: scale(1.03); }
    }

    .recording-hint {
      font-size: 11px;
      color: #ef4444;
      font-weight: 700;
    }

    .steps-row {
      display: flex;
      justify-content: center;
      gap: 8px;

      .step-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #cbd5e1;

        &.active {
          background: #3b82f6;
          transform: scale(1.2);
        }

        &.done {
          background: #16a34a;
        }
      }
    }
  `]
})
export class SpeakingModalComponent {
  private questService = inject(QuestService);
  private gameService = inject(GameService);
  private playerService = inject(PlayerService);
  private speech = inject(SpeechService);

  public activeModal = this.questService.activeActivityModal;
  public phrases = SPEAKING_PHRASES;
  public currentIndex: number = 0;
  public isRecording: boolean = false;
  private recordTimer: ReturnType<typeof setTimeout> | null = null;
  private sessionAttempts: number = 1;

  get currentPhrase() {
    return this.phrases[this.currentIndex];
  }

  public listen(): void {
    this.speech.speak(this.currentPhrase.en);
  }

  public toggleRecord(): void {
    if (this.isRecording) return;
    this.isRecording = true;

    this.recordTimer = setTimeout(() => {
      this.recordTimer = null;
      this.isRecording = false;
      this.onPhrasePassed();
    }, 1800);
  }

  private onPhrasePassed(): void {
    try {
      confetti({ particleCount: 50, spread: 50 });
    } catch {}

    if (this.currentIndex < this.phrases.length - 1) {
      this.currentIndex++;
      this.listen();
    } else {
      const attempts = this.sessionAttempts;
      const wasLevelCompleted = this.questService.quest().status === 'completed';
      const firstCompletion = !this.questService.quest().steps[5]?.isCompleted;
      if (firstCompletion) {
        this.playerService.addXp(200);
      }

      const grade = this.gameService.recordActivityGrade({
        levelId: 1,
        activityType: 'listening_speaking',
        title: 'Actividad 4: Expresión Oral (Speaking)',
        attempts,
        notes: `Práctica oral completada en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}.`,
      });

      if (!wasLevelCompleted) {
        this.questService.advanceQuestTo(6);
      }

      this.gameService.showFeedback({
        title: `¡PRONUNCIACIÓN PERFECTA! • Nota: ${grade.score}/${grade.maxScore} (${grade.label})`,
        message: `¡Has dominado las frases orales en ${attempts} ${attempts === 1 ? 'intento' : 'intentos'}!`,
        isSuccess: true,
        tip: wasLevelCompleted
          ? 'Actividad rejugada. Tu nota fue actualizada en la Bitácora.'
          : 'Ahora ve a hablar con Don Mateo para recibir tu certificación y tus 100 Soles.',
        onContinue: () => {
          this.currentIndex = 0;
          this.sessionAttempts = 1;
          this.isRecording = false;
          this.questService.activeActivityModal.set('none');
          if (!wasLevelCompleted) {
            this.questService.openDialogue('mateo', 'mateo_reward');
          }
        }
      });
    }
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
}
