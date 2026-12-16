import { Component, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { SpeechService } from '../../services/speech.service';

@Component({
  selector: 'app-feedback-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="feedback-backdrop" *ngIf="modal()">
      <div class="feedback-shell animate-float" [class.is-error]="!modal()?.isSuccess">
        <!-- Top Banner -->
        <div class="feedback-banner" [class.error-banner]="!modal()?.isSuccess">
          <div class="status-badge">
            {{ modal()?.isSuccess ? '✔' : '⚠' }}
          </div>
          <h3>
            {{ modal()?.isSuccess ? '¡BIEN HECHO! • Well Done' : '¡Inténtalo de nuevo! • Try Again' }}
          </h3>
        </div>

        <div class="feedback-body">
          <h4 *ngIf="modal()?.title" class="grade-title">
            {{ modal()?.title }}
          </h4>

          <p class="feedback-message">
            {{ modal()?.message }}
          </p>

          <div *ngIf="modal()?.englishPhrase" class="phrase-box">
            <span class="phrase-quote">"{{ modal()?.englishPhrase }}"</span>
            <button
              type="button"
              class="audio-btn"
              title="Escuchar pronunciación"
              (click)="speak(modal()?.englishPhrase!)"
            >
              🔊 Audio
            </button>
          </div>

          <div *ngIf="modal()?.tip" class="tip-box">
            {{ modal()?.isSuccess ? '➡️' : '💡' }}
            <strong>{{ modal()?.tipLabel ?? (modal()?.isSuccess ? 'Siguiente actividad:' : 'Consejo:') }}</strong>
            {{ modal()?.tip }}
          </div>

          <button
            type="button"
            class="cartoon-btn"
            [class.cartoon-btn-orange]="modal()?.isSuccess"
            [class.cartoon-btn-red]="!modal()?.isSuccess"
            (click)="handleAction()"
          >
            {{ modal()?.primaryActionLabel ?? (modal()?.isSuccess ? 'CONTINUE ➔' : 'TRY AGAIN ↺') }}
          </button>
          <button
            *ngIf="modal()?.secondaryActionLabel && modal()?.onSecondaryAction"
            type="button"
            class="cartoon-btn cartoon-btn-secondary"
            (click)="handleSecondaryAction()"
          >
            {{ modal()?.secondaryActionLabel }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .feedback-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(15, 23, 42, 0.72);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 200;
      padding: 16px;
      font-family: 'Outfit', system-ui, sans-serif;
    }

    .feedback-shell {
      width: 100%;
      max-width: 420px;
      border-radius: 28px;
      border: 5px solid #f5dfc0;
      background: #ffffff;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.5);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .feedback-banner {
      background: linear-gradient(95deg, #4ade80 0%, #22c55e 50%, #16a34a 100%);
      border-bottom: 4px solid #f5dfc0;
      padding: 12px 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;

      &.error-banner {
        background: linear-gradient(95deg, #f87171 0%, #ef4444 50%, #dc2626 100%);
      }

      h3 {
        margin: 0;
        font-size: 17px;
        font-weight: 900;
        color: #ffffff;
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
      }
    }

    .status-badge {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #ffffff;
      border: 2.5px solid #f5dfc0;
      color: #16a34a;
      font-size: 17px;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .error-banner .status-badge {
      color: #dc2626;
    }

    .feedback-body {
      padding: 16px 20px 18px;
      background: linear-gradient(180deg, #ffffff 0%, #fffaf0 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 10px;
    }

    .grade-title {
      margin: 0;
      font-size: 13px;
      font-weight: 900;
      color: #9a3412;
      background: #ffedd5;
      border: 1.5px solid #fed7aa;
      border-radius: 999px;
      padding: 4px 12px;
    }

    .feedback-message {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      color: #334155;
      line-height: 1.45;
    }

    .phrase-box {
      width: 100%;
      background: #f0f9ff;
      border: 2.5px solid #bae6fd;
      border-radius: 16px;
      padding: 10px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;

      .phrase-quote {
        font-size: 13px;
        font-weight: 800;
        color: #0f172a;
        text-align: left;
      }

      .audio-btn {
        background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
        border: 2px solid #e0f2fe;
        box-shadow: 0 2px 0 #0369a1;
        border-radius: 999px;
        padding: 5px 11px;
        color: #ffffff;
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 900;
        cursor: pointer;
        flex-shrink: 0;
      }
    }

    .tip-box {
      width: 100%;
      background: #fff7ed;
      border: 2px solid #fed7aa;
      border-radius: 14px;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 600;
      color: #9a3412;
      text-align: left;
      line-height: 1.35;
    }

    .cartoon-btn {
      width: 100%;
      margin-top: 2px;
      border-radius: 999px;
      border: 4px solid #f5dfc0;
      padding: 11px 18px;
      font-family: inherit;
      font-size: 15px;
      font-weight: 900;
      color: #ffffff;
      cursor: pointer;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
      transition: transform 0.12s ease;

      &:hover {
        transform: translateY(-2px);
      }
    }

    .cartoon-btn-orange {
      background: linear-gradient(180deg, #fbbf24 0%, #f59e0b 45%, #f97316 100%);
      box-shadow: 0 4px 0 #c2410c, 0 8px 16px rgba(15, 23, 42, 0.25);
    }

    .cartoon-btn-red {
      background: linear-gradient(180deg, #f87171 0%, #dc2626 100%);
      box-shadow: 0 4px 0 #991b1b, 0 8px 16px rgba(15, 23, 42, 0.25);
    }

    .cartoon-btn-secondary {
      background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
      box-shadow: 0 4px 0 #0369a1, 0 8px 16px rgba(15, 23, 42, 0.2);
      font-size: 13px;
    }
  `]
})
export class FeedbackModalComponent {
  private gameService = inject(GameService);
  private speech = inject(SpeechService);

  public modal = this.gameService.feedbackModal;

  constructor() {
    effect(() => {
      if (!this.modal()) {
        this.speech.cancel(this);
      }
    });
  }

  public speak(phrase: string): void {
    this.speech.speakWithOwner(this, phrase);
  }

  public handleAction(): void {
    const current = this.modal();
    this.gameService.closeFeedback();
    if (!current) return;

    if (current.isSuccess && current.onContinue) {
      current.onContinue();
    } else if (!current.isSuccess && current.onRetry) {
      current.onRetry();
    }
  }

  public handleSecondaryAction(): void {
    const current = this.modal();
    this.gameService.closeFeedback();
    current?.onSecondaryAction?.();
  }
}
