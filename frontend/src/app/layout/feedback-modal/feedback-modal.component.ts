import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { SpeechService } from '../../services/speech.service';

@Component({
  selector: 'app-feedback-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="modal()" style="
      position: absolute;
      inset: 0;
      background-color: rgba(0, 0, 0, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 200;
      padding: 16px;
    ">
      <div 
        class="rpg-box animate-float"
        [style.border]="modal()?.isSuccess ? '4px solid #16a34a' : '4px solid #dc2626'"
        style="
          width: 100%;
          max-width: 380px;
          padding: 24px 20px;
          text-align: center;
          background-color: #ffffff;
        "
      >
        <div style="
          display: flex;
          justify-content: center;
          margin-bottom: 14px;
        ">
          <div *ngIf="modal()?.isSuccess" style="
            width: 60px;
            height: 60px;
            border-radius: 50%;
            background-color: #dcfce7;
            border: 3px solid #16a34a;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #16a34a;
            font-size: 32px;
          ">
            <span>✔</span>
          </div>
          <div *ngIf="!modal()?.isSuccess" style="
            width: 60px;
            height: 60px;
            border-radius: 50%;
            background-color: #fee2e2;
            border: 3px solid #dc2626;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #dc2626;
            font-size: 32px;
          ">
            <span>⚠</span>
          </div>
        </div>

        <h3 style="
          font-size: 20px;
          font-weight: 800;
          margin-bottom: 6px;
        " [style.color]="modal()?.isSuccess ? '#15803d' : '#b91c1c'">
          {{ modal()?.isSuccess ? '¡BIEN HECHO! / Well done' : '¡Inténtalo de nuevo! / Try Again!' }}
        </h3>
        
        <h4 *ngIf="modal()?.title" style="
          font-size: 14px;
          font-weight: 700;
          color: #475569;
          margin-bottom: 10px;
        ">
          {{ modal()?.title }}
        </h4>

        <p style="
          font-size: 14px;
          color: #334155;
          line-height: 1.5;
          margin-bottom: 14px;
        ">
          {{ modal()?.message }}
        </p>

        <div *ngIf="modal()?.englishPhrase" style="
          background-color: #f1f5f9;
          border: 2px dashed #94a3b8;
          border-radius: 10px;
          padding: 10px 14px;
          margin-bottom: 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        ">
          <span style="
            font-family: monospace;
            font-size: 14px;
            font-weight: 700;
            color: #1e293b;
            text-align: left;
          ">
            "{{ modal()?.englishPhrase }}"
          </span>
          <button
            (click)="speak(modal()?.englishPhrase!)"
            title="Escuchar pronunciación"
            style="
              background: #3b82f6;
              border: none;
              border-radius: 8px;
              padding: 7px 10px;
              color: white;
              cursor: pointer;
              display: flex;
              align-items: center;
              gap: 4px;
              font-size: 12px;
              font-weight: 700;
            "
          >
            <span>🔊 Audio</span>
          </button>
        </div>

        <div *ngIf="modal()?.tip" style="
          background-color: #fefce8;
          border: 1px solid #f59e0b;
          border-radius: 8px;
          padding: 10px;
          font-size: 12px;
          color: #92400e;
          margin-bottom: 18px;
          text-align: left;
          line-height: 1.4;
        ">
          💡 <strong>Consejo pedagógico:</strong> {{ modal()?.tip }}
        </div>

        <div style="display: flex; gap: 8px; justify-content: center;">
          <button
            (click)="handleAction()"
            [class.rpg-btn-green]="modal()?.isSuccess"
            [class.rpg-btn-red]="!modal()?.isSuccess"
            class="rpg-btn"
            style="width: 100%; font-size: 15px; font-weight: 800; padding: 12px;"
          >
            <span>{{ modal()?.isSuccess ? 'CONTINUE ➔' : 'TRY AGAIN ↺' }}</span>
          </button>
        </div>
      </div>
    </div>
  `
})
export class FeedbackModalComponent {
  private gameService = inject(GameService);
  private speech = inject(SpeechService);

  public modal = this.gameService.feedbackModal;

  public speak(phrase: string): void {
    this.speech.speak(phrase);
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
}
