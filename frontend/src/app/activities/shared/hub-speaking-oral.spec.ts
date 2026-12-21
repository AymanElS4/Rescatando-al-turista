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
import { AudioRecorderService } from '../../services/audio-recorder.service';
import { correctSubmission } from '../../testing/burned-solutions';
import { HubSpeakingBase } from './hub-speaking.base';
import { LevelThreeSpeakingModalComponent } from '../speaking/nivel-3/level-three-speaking.component';
import { LevelFourSpeakingModalComponent } from '../speaking/nivel-4/level-four-speaking.component';
import { LevelFiveSpeakingModalComponent } from '../speaking/nivel-5/level-five-speaking.component';
import { LevelSixSpeakingModalComponent } from '../speaking/nivel-6/level-six-speaking.component';

const CASES: Array<{ level: 3 | 4 | 5 | 6; component: Type<HubSpeakingBase> }> = [
  { level: 3, component: LevelThreeSpeakingModalComponent },
  { level: 4, component: LevelFourSpeakingModalComponent },
  { level: 5, component: LevelFiveSpeakingModalComponent },
  { level: 6, component: LevelSixSpeakingModalComponent },
];

describe('Speaking 3-6: voz como modo principal y selección como respaldo', () => {
  let recorder: {
    isSupported: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    localStorage.clear();
    recorder = {
      isSupported: vi.fn(() => true),
      start: vi.fn(async () => undefined),
      stop: vi.fn(async () => new Blob(['wav'], { type: 'audio/wav' })),
      cancel: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AudioRecorderService, useValue: recorder },
        { provide: SpeechService, useValue: { speak: vi.fn(), speakWithOwner: vi.fn(), cancel: vi.fn() } },
        { provide: AudioSynthesisService, useValue: {
          playClick: vi.fn(), playSuccess: vi.fn(), playError: vi.fn(), playDialogueBlip: vi.fn(), setEnabled: vi.fn(), setVolume: vi.fn(),
        } },
      ],
    });
  });

  afterEach(() => localStorage.clear());

  async function completeNonSpeaking(level: number): Promise<void> {
    const api = TestBed.inject(GameApiService);
    const exercises = BURNED_LEVELS[level].nivel.ejercicios.filter((e) => e.obligatorio).sort((a, b) => a.orden - b.orden);
    const firstSpeaking = exercises.findIndex((e) => e.tipo === 'SELECCION');
    for (const exercise of exercises.slice(0, firstSpeaking)) {
      await firstValueFrom(api.submitAttempt(correctSubmission(level, exercise)));
    }
  }

  function open(component: Type<HubSpeakingBase>): ComponentFixture<HubSpeakingBase> {
    const fixture = TestBed.createComponent(component);
    fixture.componentInstance.open = true;
    fixture.componentInstance.ngOnChanges({ open: new SimpleChange(false, true, true) });
    fixture.detectChanges();
    return fixture;
  }

  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  /** Graba y responde la transcripción del backend; devuelve tras procesar la respuesta. */
  async function speak(fixture: ComponentFixture<HubSpeakingBase>, transcription: string): Promise<void> {
    const http = TestBed.inject(HttpTestingController);
    const cmp = fixture.componentInstance;
    await cmp.startRecording();
    expect(cmp.isRecording()).toBe(true);
    const stopped = cmp.stopRecording();
    await stopped;
    const req = http.expectOne((r) => r.url.endsWith('/speech/recognize/'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    req.flush({ transcripcion: transcription, confianza_reconocimiento: 0.9 });
    await flush();
    fixture.detectChanges();
  }

  for (const { level, component } of CASES) {
    describe(`Nivel ${level}`, () => {
      it('con internet y micrófono usa la voz: muestra la frase, el botón de grabar y oculta la selección', async () => {
        await completeNonSpeaking(level);
        const fixture = open(component);
        const cmp = fixture.componentInstance;
        const html = fixture.nativeElement as HTMLElement;
        expect(cmp.mode()).toBe('oral');
        expect(html.querySelector('.mic-btn')).not.toBeNull();
        expect(html.querySelector('.oral-target-text')?.textContent).toContain(cmp.targetPhrase());
        expect(html.querySelectorAll('.choice-btn')).toHaveLength(0);
        // la frase objetivo es la opción correcta del ejercicio
        const exercise = cmp.currentExercise()!;
        const right = correctSubmission(level, exercise).opcion_seleccionada;
        expect(cmp.options(exercise).find((o) => o.opcion_id === right)?.texto).toBe(cmp.targetPhrase());
      });

      it('una frase aprobada registra el intento correcto de selección y avanza; todos los turnos con voz completan la actividad', async () => {
        await completeNonSpeaking(level);
        const api = TestBed.inject(GameApiService);
        const game = TestBed.inject(GameService);
        const fixture = open(component);
        const cmp = fixture.componentInstance;
        const completed = vi.fn();
        cmp.completedActivity.subscribe(completed);
        const turns = cmp.oralExercises().length;

        for (let turn = 0; turn < turns; turn++) {
          if (cmp.phase() === 'intermission') cmp.endIntermission();
          fixture.detectChanges();
          expect(cmp.mode()).toBe('oral');
          const exercise = cmp.currentExercise()!;
          await speak(fixture, cmp.targetPhrase().toUpperCase());
          expect(game.feedbackModal()?.isSuccess).toBe(true);
          expect(game.feedbackModal()?.message).toContain('Coincidencia: 100%');
          expect(api.levelCompletedExerciseIds(level).has(exercise.ejercicio_id)).toBe(true);
          game.feedbackModal()!.onContinue!();
          game.closeFeedback();
          fixture.detectChanges();
        }
        expect(completed).toHaveBeenCalledTimes(1);
        TestBed.inject(HttpTestingController).match(() => true);
      });

      it('una frase que no alcanza el 50 % no avanza y ofrece reintentar o elegir la respuesta', async () => {
        await completeNonSpeaking(level);
        const api = TestBed.inject(GameApiService);
        const game = TestBed.inject(GameService);
        const fixture = open(component);
        const cmp = fixture.componentInstance;
        const exercise = cmp.currentExercise()!;
        await speak(fixture, 'banana');
        expect(game.feedbackModal()?.isSuccess).toBe(false);
        expect(game.feedbackModal()?.secondaryActionLabel).toBeTruthy();
        expect(cmp.oralResult()?.passed).toBe(false);
        expect(api.levelCompletedExerciseIds(level).has(exercise.ejercicio_id)).toBe(false);
        expect(cmp.currentIndex()).toBe(0);
        // reintentar mantiene la voz
        game.feedbackModal()!.onRetry!();
        game.closeFeedback();
        expect(cmp.mode()).toBe('oral');
        // pasar a selección desde el aviso
        await speak(fixture, 'banana');
        game.feedbackModal()!.onSecondaryAction!();
        game.closeFeedback();
        fixture.detectChanges();
        expect(cmp.mode()).toBe('selection');
        expect((fixture.nativeElement as HTMLElement).querySelectorAll('.choice-btn')).toHaveLength(3);
        expect((fixture.nativeElement as HTMLElement).querySelector('.selection-notice')).not.toBeNull();
      });

      it('sin internet usa selección; al volver la conexión regresa a la voz', async () => {
        await completeNonSpeaking(level);
        const api = TestBed.inject(GameApiService);
        const fixture = open(component);
        const cmp = fixture.componentInstance;
        api.isOnline.set(false);
        fixture.detectChanges();
        const html = fixture.nativeElement as HTMLElement;
        expect(cmp.mode()).toBe('selection');
        expect(html.querySelectorAll('.choice-btn')).toHaveLength(3);
        expect(html.querySelector('.mic-btn')).toBeNull();
        expect(html.querySelector('.selection-notice')?.textContent).toContain('Sin conexión');
        api.isOnline.set(true);
        fixture.detectChanges();
        expect(cmp.mode()).toBe('oral');
      });

      it('con el modo Offline del HUD o sin soporte de micrófono usa selección', async () => {
        await completeNonSpeaking(level);
        const game = TestBed.inject(GameService);
        const fixture = open(component);
        const cmp = fixture.componentInstance;
        game.updateSettings({ isOnlineMode: false });
        fixture.detectChanges();
        expect(cmp.mode()).toBe('selection');
        game.updateSettings({ isOnlineMode: true });
        recorder.isSupported.mockReturnValue(false);
        fixture.detectChanges();
        expect(cmp.mode()).toBe('selection');
        expect(cmp.selectionReason()).toContain('no permite grabar');
      });

      it('si el micrófono falla pasa solo a selección y el jugador puede volver a la voz', async () => {
        await completeNonSpeaking(level);
        recorder.start.mockRejectedValueOnce(new Error('Permission denied'));
        const fixture = open(component);
        const cmp = fixture.componentInstance;
        await cmp.startRecording();
        fixture.detectChanges();
        expect(cmp.mode()).toBe('selection');
        expect(cmp.selectionReason()).toContain('Permission denied');
        (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.selection-notice .mode-switch-btn')!.click();
        fixture.detectChanges();
        expect(cmp.mode()).toBe('oral');
      });

      it('si el backend de voz falla (503 / sin red) pasa a selección y se puede responder con la opción', async () => {
        await completeNonSpeaking(level);
        const api = TestBed.inject(GameApiService);
        const game = TestBed.inject(GameService);
        const http = TestBed.inject(HttpTestingController);
        const fixture = open(component);
        const cmp = fixture.componentInstance;
        await cmp.startRecording();
        await cmp.stopRecording();
        http.expectOne((r) => r.url.endsWith('/speech/recognize/'))
          .flush({ error: 'Modelo no disponible' }, { status: 503, statusText: 'Service Unavailable' });
        await flush();
        fixture.detectChanges();
        expect(cmp.mode()).toBe('selection');
        expect(cmp.selectionReason()).toContain('No se pudo evaluar tu voz');
        const exercise = cmp.currentExercise()!;
        const right = correctSubmission(level, exercise).opcion_seleccionada!;
        const index = cmp.options(exercise).findIndex((o) => o.opcion_id === right);
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.choice-btn')[index].click();
        fixture.detectChanges();
        expect(game.feedbackModal()?.isSuccess).toBe(true);
        expect(api.levelCompletedExerciseIds(level).has(exercise.ejercicio_id)).toBe(true);
      });

      it('cerrar la actividad cancela la grabación en curso', async () => {
        await completeNonSpeaking(level);
        const fixture = open(component);
        const cmp = fixture.componentInstance;
        await cmp.startRecording();
        expect(cmp.isRecording()).toBe(true);
        cmp.close();
        expect(recorder.cancel).toHaveBeenCalled();
        expect(cmp.isRecording()).toBe(false);
      });
    });
  }
});
