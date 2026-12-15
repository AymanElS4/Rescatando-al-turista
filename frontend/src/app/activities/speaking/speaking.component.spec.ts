import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SpeakingModalComponent } from './speaking.component';
import { AudioRecorderService } from '../../services/audio-recorder.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { GameApiService } from '../../services/game-api.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { QuestService } from '../../services/quest.service';
import { SpeechService } from '../../services/speech.service';

describe('SpeakingModalComponent microphone flow', () => {
  let component: SpeakingModalComponent;
  let fixture: ComponentFixture<SpeakingModalComponent>;
  let resolveRecorderStart: () => void;
  let speech: {
    speak: ReturnType<typeof vi.fn>;
    speakWithOwner: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    const phrase = 'I recommend you to wear a tanktop.';
    const recorder = {
      start: vi.fn(() => new Promise<void>((resolve) => {
        resolveRecorderStart = resolve;
      })),
      cancel: vi.fn(),
    };
    speech = { speak: vi.fn(), speakWithOwner: vi.fn(), cancel: vi.fn() };

    TestBed.configureTestingModule({
      imports: [SpeakingModalComponent],
      providers: [
        { provide: AudioRecorderService, useValue: recorder },
        { provide: AudioSynthesisService, useValue: { playPop: vi.fn() } },
        {
          provide: GameApiService,
          useValue: {
            level: signal({
              ejercicios: [
                {
                  ejercicio_id: 'lima-speaking',
                  tipo: 'ORAL',
                  orden: 4,
                  obligatorio: true,
                  enunciado: phrase,
                  frases_objetivo: [phrase],
                },
              ],
            }),
            progress: signal(null),
            attempts: signal([]),
          },
        },
        { provide: GameService, useValue: {} },
        { provide: PlayerService, useValue: {} },
        { provide: QuestService, useValue: { activeActivityModal: signal('listening_speaking') } },
        { provide: SpeechService, useValue: speech },
      ],
    });

    fixture = TestBed.createComponent(SpeakingModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows the stop control as soon as recording starts without playing the model', async () => {
    const starting = component.startRecording();

    expect(component.isStartingRecording()).toBe(true);
    expect(component.isRecording()).toBe(false);
    expect(speech.speakWithOwner).not.toHaveBeenCalled();

    resolveRecorderStart();
    await starting;
    fixture.detectChanges();

    expect(component.isStartingRecording()).toBe(false);
    expect(component.isRecording()).toBe(true);
    expect(
      fixture.nativeElement.querySelector('.mic-cartoon-btn.recording')?.textContent,
    ).toContain('Terminar grabación y evaluar');
    expect(fixture.nativeElement.querySelector('.listen-pill-btn').disabled).toBe(true);
  });
});
