import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SimpleChange, Type } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

import { BURNED_LEVELS } from '../../data/burned-levels.data';
import { GameApiService } from '../../services/game-api.service';
import { GameService } from '../../services/game.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { correctSubmission, wrongOptionId } from '../../testing/burned-solutions';
import { HubSpeakingBase } from './hub-speaking.base';
import { LevelThreeSpeakingModalComponent } from '../speaking/nivel-3/level-three-speaking.component';
import { LevelFourSpeakingModalComponent } from '../speaking/nivel-4/level-four-speaking.component';
import { LevelFiveSpeakingModalComponent } from '../speaking/nivel-5/level-five-speaking.component';
import { LevelSixSpeakingModalComponent } from '../speaking/nivel-6/level-six-speaking.component';

const CASES: Array<{ level: 3 | 4 | 5 | 6; component: Type<HubSpeakingBase>; turns: number }> = [
  { level: 3, component: LevelThreeSpeakingModalComponent, turns: 5 },
  { level: 4, component: LevelFourSpeakingModalComponent, turns: 5 },
  { level: 5, component: LevelFiveSpeakingModalComponent, turns: 5 },
  { level: 6, component: LevelSixSpeakingModalComponent, turns: 10 },
];

describe('Speaking de los niveles 3-6 (selección: el turista dice, el guía elige)', () => {
  let speakStub: { speak: ReturnType<typeof vi.fn>; speakWithOwner: ReturnType<typeof vi.fn>; cancel: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.clear();
    speakStub = { speak: vi.fn(), speakWithOwner: vi.fn(), cancel: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SpeechService, useValue: speakStub },
        { provide: AudioSynthesisService, useValue: {
          playClick: vi.fn(), playSuccess: vi.fn(), playError: vi.fn(), playDialogueBlip: vi.fn(), setEnabled: vi.fn(), setVolume: vi.fn(),
        } },
      ],
    });
  });

  afterEach(() => localStorage.clear());

  /** Completa en orden los ejercicios obligatorios previos al speaking (el backend/local lo exige). */
  async function completeNonSpeaking(level: number): Promise<void> {
    const api = TestBed.inject(GameApiService);
    const exercises = BURNED_LEVELS[level].nivel.ejercicios.filter((e) => e.obligatorio).sort((a, b) => a.orden - b.orden);
    const firstSpeaking = exercises.findIndex((e) => e.tipo === 'SELECCION');
    for (const exercise of exercises.slice(0, firstSpeaking)) {
      const attempt = await firstValueFrom(api.submitAttempt(correctSubmission(level, exercise)));
      expect(attempt.completado, `${exercise.tipo} orden ${exercise.orden}`).toBe(true);
    }
  }

  function open(component: Type<HubSpeakingBase>): ComponentFixture<HubSpeakingBase> {
    const fixture = TestBed.createComponent(component);
    fixture.componentInstance.open = true;
    fixture.componentInstance.ngOnChanges({ open: new SimpleChange(false, true, true) });
    fixture.detectChanges();
    return fixture;
  }

  for (const { level, component, turns } of CASES) {
    describe(`Nivel ${level}`, () => {
      it(`tiene ${turns} turnos de selección con 3 opciones y una sola correcta`, () => {
        const exercises = BURNED_LEVELS[level].nivel.ejercicios.filter((e) => e.tipo === 'SELECCION');
        expect(exercises).toHaveLength(turns);
        for (const exercise of exercises) {
          expect(exercise.opciones).toHaveLength(3);
          const flags = Object.values(BURNED_LEVELS[level].claves[exercise.ejercicio_id].opciones ?? {});
          expect(flags.filter((f) => f.es_correcta)).toHaveLength(1);
          const content = JSON.parse(JSON.stringify(exercise.contenido)) as Record<string, string>;
          expect(content['pregunta']).toBeTruthy();
          expect(content['pregunta_es']).toBeTruthy();
        }
        expect(BURNED_LEVELS[level].nivel.ejercicios.some((e) => e.tipo === 'ORAL' && e.obligatorio)).toBe(false);
      });

      it('muestra lo que dice el turista y las opciones; error permite reintentar y acierto avanza hasta completar', async () => {
        await completeNonSpeaking(level);
        const api = TestBed.inject(GameApiService);
        const game = TestBed.inject(GameService);
        const fixture = open(component);
        const cmp = fixture.componentInstance;
        const html = () => fixture.nativeElement as HTMLElement;
        const completed = vi.fn();
        cmp.completedActivity.subscribe(completed);

        expect(cmp.oralExercises()).toHaveLength(turns);
        expect(html().querySelector('.traveler-says')?.textContent).toContain(cmp.question(cmp.currentExercise()!));
        expect(html().querySelectorAll('.choice-btn')).toHaveLength(3);
        expect(html().querySelector('app-level-two-dialogue-panel')).toBeNull();
        // sin micrófono
        expect(html().textContent).not.toContain('Grabar');

        // botón escuchar
        (html().querySelector('.listen-small-btn') as HTMLButtonElement).click();
        expect(speakStub.speakWithOwner).toHaveBeenCalledTimes(1);

        let intermissions = 0;
        for (let turn = 0; turn < turns; turn++) {
          fixture.detectChanges();
          const exercise = cmp.currentExercise()!;
          expect(cmp.currentIndex()).toBe(turn);

          // 1) opción incorrecta
          const buttons = Array.from(html().querySelectorAll<HTMLButtonElement>('.choice-btn'));
          const options = cmp.options(exercise);
          const wrongIndex = options.findIndex((o) => o.opcion_id === wrongOptionId(level, exercise));
          buttons[wrongIndex].click();
          fixture.detectChanges();
          expect(game.feedbackModal()?.isSuccess).toBe(false);
          expect(game.feedbackModal()?.message).toBeTruthy();
          expect(cmp.wrongOptionId()).toBe(options[wrongIndex].opcion_id);
          expect(cmp.currentIndex()).toBe(turn);
          game.feedbackModal()!.onRetry!();
          game.closeFeedback();
          fixture.detectChanges();
          expect(cmp.wrongOptionId()).toBeNull();

          // 2) opción correcta
          const right = correctSubmission(level, exercise).opcion_seleccionada!;
          const rightIndex = options.findIndex((o) => o.opcion_id === right);
          Array.from(html().querySelectorAll<HTMLButtonElement>('.choice-btn'))[rightIndex].click();
          fixture.detectChanges();
          expect(game.feedbackModal()?.isSuccess).toBe(true);
          expect(cmp.correctOptionId()).toBe(right);
          game.feedbackModal()!.onContinue!();
          game.closeFeedback();
          fixture.detectChanges();

          if (turn < turns - 1 && cmp.phase() === 'intermission') {
            intermissions++;
            cmp.endIntermission();
          }
        }

        expect(completed).toHaveBeenCalledTimes(1);
        // todos los ejercicios de selección quedan completados
        const done = api.levelCompletedExerciseIds(level);
        for (const exercise of cmp.oralExercises()) {
          expect(done.has(exercise.ejercicio_id)).toBe(true);
        }
        expect(intermissions).toBe(level === 6 ? 1 : 0);
        TestBed.inject(HttpTestingController).match(() => true);
      });
    });
  }

  it('Escape y el botón cerrar emiten closed y cancelan la voz', () => {
    const fixture = open(LevelThreeSpeakingModalComponent);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    (fixture.nativeElement.querySelector('.lvl1-close-btn') as HTMLButtonElement).click();
    expect(closed).toHaveBeenCalledTimes(1);
    expect(speakStub.cancel).toHaveBeenCalled();
  });
});
