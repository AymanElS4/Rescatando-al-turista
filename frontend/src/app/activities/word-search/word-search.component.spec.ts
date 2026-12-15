import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { WordSearchModalComponent } from './word-search.component';
import { AudioSynthesisService } from '../../services/audio.service';
import { GameApiService } from '../../services/game-api.service';
import { GameService } from '../../services/game.service';
import { PlayerService } from '../../services/player.service';
import { QuestService } from '../../services/quest.service';
import { SpeechService } from '../../services/speech.service';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('WordSearchModalComponent completion flow', () => {
  let component: WordSearchModalComponent;
  let fixture: ComponentFixture<WordSearchModalComponent>;
  let activeActivityModal: ReturnType<typeof signal<string>>;
  let openDialogue: ReturnType<typeof vi.fn>;
  let showFeedback: ReturnType<typeof vi.fn>;
  let speech: {
    speak: ReturnType<typeof vi.fn>;
    speakWithOwner: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    activeActivityModal = signal('word_search');
    openDialogue = vi.fn();
    showFeedback = vi.fn();
    speech = { speak: vi.fn(), speakWithOwner: vi.fn(), cancel: vi.fn() };
    const word = {
      palabra_id: 'sunny-id',
      palabra: 'SUNNY',
      traduccion: 'Soleado',
      pista: 'Día soleado',
    };

    TestBed.configureTestingModule({
      imports: [WordSearchModalComponent],
      providers: [
        {
          provide: AudioSynthesisService,
          useValue: {},
        },
        {
          provide: GameApiService,
          useValue: {
            getIncompletePrerequisite: vi.fn(() => null),
            exerciseByType: vi.fn(() => ({
              ejercicio_id: 'word-search-id',
              sopa_letras: {
                matriz: [Array.from('SUNNY')],
                palabras: [word],
              },
            })),
            submitAttempt: vi.fn(() => of({
              completado: true,
              retroalimentaciones: [],
            })),
          },
        },
        {
          provide: GameService,
          useValue: {
            calculateGradeFromAttempts: () => ({
              score: 20,
              maxScore: 20,
              label: 'Excelente',
            }),
            showFeedback,
          },
        },
        {
          provide: PlayerService,
          useValue: {
            addXp: vi.fn(),
            unlockBadge: vi.fn(),
          },
        },
        {
          provide: QuestService,
          useValue: {
            activeActivityModal,
            quest: signal({
              status: 'in_progress',
              steps: Array.from({ length: 6 }, () => ({ isCompleted: false })),
            }),
            openDialogue,
          },
        },
        {
          provide: SpeechService,
          useValue: speech,
        },
      ],
    });

    fixture = TestBed.createComponent(WordSearchModalComponent);
    component = fixture.componentInstance;
    component.foundWords = ['SUNNY'];
    component.foundCoordinates = {
      SUNNY: {
        palabra_id: 'sunny-id',
        fila_inicio: 0,
        columna_inicio: 0,
        fila_fin: 0,
        columna_fin: 4,
      },
    };
  });

  it('offers to continue to the next exercise or leave after completion', () => {
    component.submitCompletedPuzzle();

    const feedback = showFeedback.mock.calls[0][0];
    expect(feedback.primaryActionLabel).toBe('IR AL EJERCICIO 3 ➔');
    expect(feedback.secondaryActionLabel).toBe('SALIR DE LA ACTIVIDAD');

    feedback.onContinue();
    expect(activeActivityModal()).toBe('none');
    expect(openDialogue).toHaveBeenCalledWith('john', 'act3_done');
  });

  it('cancels speech when leaving the word search activity', () => {
    fixture.detectChanges();
    component.close();
    fixture.detectChanges();

    expect(speech.cancel).toHaveBeenCalledOnce();
  });

  it('keeps the completed progress and exits without opening the next exercise when requested', () => {
    component.submitCompletedPuzzle();

    const feedback = showFeedback.mock.calls[0][0];
    feedback.onSecondaryAction();

    expect(activeActivityModal()).toBe('none');
    expect(openDialogue).not.toHaveBeenCalled();
  });
});
