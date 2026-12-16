import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { QuestService } from '../../services/quest.service';
import { HttpClient } from '@angular/common/http';
import {
  BackendAttempt,
  BackendExercise,
  BackendProgress,
  GameApiService,
  ExerciseType,
} from '../../services/game-api.service';
import { PhaserGameComponent } from './game';
import { GameService } from '../../services/game.service';
import { of } from 'rxjs';
import { vi } from 'vitest';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

vi.mock('phaser', () => {
  const phaserMock = {
    AUTO: 'AUTO',
    Scale: { FIT: 'FIT', CENTER_BOTH: 'CENTER_BOTH' },
    Scene: class {},
    Game: class {
      events = { once: vi.fn() };
      sound = { mute: false, volume: 1 };
      input = { enabled: true };
      config: Record<string, unknown>;
      constructor(config: Record<string, unknown>) {
        this.config = config;
      }
      destroy(): void {}
    },
  };
  return {
    ...phaserMock,
    default: phaserMock,
  };
});

describe('PhaserGameComponent', () => {
  let component: PhaserGameComponent;
  let fixture: ComponentFixture<PhaserGameComponent>;
  let questService: QuestService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PhaserGameComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { currentUser: () => null, logout: () => undefined },
        },
      ],
    }).compileComponents();

    questService = TestBed.inject(QuestService);
    vi.spyOn(TestBed.inject(GameApiService), 'loadGameData').mockReturnValue(of(undefined));
    fixture = TestBed.createComponent(PhaserGameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders mobile controls deck only during active airport gameplay without open modals', () => {
    expect(fixture.nativeElement.querySelector('.mobile-controls-deck')).toBeNull();

    questService.inAirportGameplay.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.mobile-controls-deck')).not.toBeNull();

    questService.nearbyInteractTarget.set('bag');
    fixture.detectChanges();
    const interactBtn = fixture.nativeElement.querySelector('.mobile-interact-btn') as HTMLButtonElement;
    expect(interactBtn.textContent).toContain('Elegir');
    expect(interactBtn.disabled).toBe(false);

    questService.nearbyInteractTarget.set('passport');
    fixture.detectChanges();
    expect(interactBtn.textContent).toContain('Elegir');
    expect(interactBtn.disabled).toBe(false);

    questService.activeActivityModal.set('sentence_matching');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.mobile-controls-deck')).toBeNull();
  });

  it('sets and releases virtual directions cleanly', () => {
    component.setDirection('left', true);
    expect((component as unknown as { airportScene: { virtualInput: Record<string, boolean> } }).airportScene.virtualInput['left']).toBe(true);

    component.releaseAllDirections();
    expect((component as unknown as { airportScene: { virtualInput: Record<string, boolean> } }).airportScene.virtualInput['left']).toBe(false);
  });

  it('formats nested backend validation errors without object placeholders', () => {
    const gameApi = TestBed.inject(GameApiService);
    const message = gameApi.getErrorMessage({
      error: {
        objetos_encontrados: [{ x: ['El valor tiene demasiados decimales.'] }],
      },
    });

    expect(message).toContain('objetos_encontrados:');
    expect(message).toContain('x: El valor tiene demasiados decimales.');
    expect(message).not.toContain('[object Object]');
    expect(gameApi.getErrorMessage({ error: ['Debes completar el ejercicio anterior.'] }))
      .toBe('Debes completar el ejercicio anterior.');
  });

  it('finds an incomplete required exercise from the current level run', () => {
    const gameApi = TestBed.inject(GameApiService);
    const exercise = (
      id: string,
      type: ExerciseType,
      order: number,
    ): BackendExercise => ({
      ejercicio_id: id,
      tipo: type,
      orden: order,
      enunciado: id,
      frases_objetivo: [],
      recompensa_soles: 0,
      instruccion: '',
      obligatorio: true,
      contenido: [],
      idioma: 'en',
      introduccion_titulo: '',
      introduccion_contenido: '',
      objetivo_aprendizaje: '',
      introduccion_recurso_visual: '',
      opciones: [],
      audios: [],
    });
    const bagExercise = exercise('bag', 'BUSCAR_OBJETOS', 1);
    const wordSearchExercise = exercise('word-search', 'SOPA_DE_LETRAS', 2);

    gameApi.level.set({
      nivel_id: 'level-1',
      numero: 1,
      titulo: 'Nivel 1',
      descripcion: '',
      ejercicios: [bagExercise, wordSearchExercise],
    });
    gameApi.progress.set({
      progreso_id: 'progress-1',
      nivel: 'level-1',
      nivel_titulo: 'Nivel 1',
      estado: 'EN_PROGRESO',
      fecha_inicio: null,
      fecha_finalizacion: null,
      fecha_reinicio: '2026-01-01T00:00:00Z',
      ejercicios_completados: 0,
      ejercicios_totales: 2,
    });

    expect(gameApi.getIncompletePrerequisite('SOPA_DE_LETRAS')?.ejercicio_id).toBe('bag');

    const completedBagAttempt: BackendAttempt = {
      intento_id: 'attempt-1',
      ejercicio: 'bag',
      tipo_intento: 'BUSCAR_OBJETOS',
      fecha_hora: '2026-01-01T00:01:00Z',
      completado: true,
      es_correcto: true,
      puntuacion: 100,
      estado_sincronizacion: 'SINCRONIZADO',
      retroalimentaciones: [],
    };
    gameApi.attempts.set([completedBagAttempt]);
    expect(gameApi.getIncompletePrerequisite('SOPA_DE_LETRAS')).toBeNull();

    gameApi.attempts.set([{
      ...completedBagAttempt,
      fecha_hora: '2025-12-31T23:59:00Z',
    }]);
    expect(gameApi.getIncompletePrerequisite('SOPA_DE_LETRAS')?.ejercicio_id).toBe('bag');
  });

  it('gates Level 2 activities by completed exercises in the current run', () => {
    const gameApi = TestBed.inject(GameApiService);
    const exercise = (id: string, type: ExerciseType, order: number): BackendExercise => ({
      ejercicio_id: id,
      tipo: type,
      orden: order,
      enunciado: id,
      frases_objetivo: [],
      recompensa_soles: 0,
      instruccion: '',
      obligatorio: true,
      contenido: [],
      idioma: 'en',
      introduccion_titulo: '',
      introduccion_contenido: '',
      objetivo_aprendizaje: '',
      introduccion_recurso_visual: '',
      opciones: [],
      audios: [],
    });
    const passport = exercise('passport', 'BUSCAR_OBJETOS', 1);
    const travelers = exercise('travelers', 'UNIR_CON_LINEAS', 2);
    const wordSearch = exercise('word-search', 'SOPA_DE_LETRAS', 3);
    const progress: BackendProgress = {
      progreso_id: 'progress-2',
      nivel: 'level-2',
      nivel_titulo: 'Nivel 2',
      estado: 'EN_PROGRESO',
      fecha_inicio: null,
      fecha_finalizacion: null,
      fecha_reinicio: '2026-01-01T00:00:00Z',
      ejercicios_completados: 0,
      ejercicios_totales: 3,
    };
    gameApi.levelTwo.set({
      nivel_id: 'level-2',
      numero: 2,
      titulo: 'Nivel 2',
      descripcion: '',
      ejercicios: [passport, travelers, wordSearch],
    });
    gameApi.progresses.set([progress]);

    expect(gameApi.getIncompleteLevelTwoPrerequisite('UNIR_CON_LINEAS')?.ejercicio_id).toBe('passport');
    expect(gameApi.getIncompleteLevelTwoPrerequisite('SOPA_DE_LETRAS')?.ejercicio_id).toBe('passport');

    gameApi.attempts.set([{
      intento_id: 'attempt-passport',
      ejercicio: 'passport',
      tipo_intento: 'BUSCAR_OBJETOS',
      fecha_hora: '2026-01-02T00:00:00Z',
      completado: true,
      es_correcto: true,
      puntuacion: 100,
      estado_sincronizacion: 'SINCRONIZADO',
      retroalimentaciones: [],
    }]);
    expect(gameApi.getIncompleteLevelTwoPrerequisite('UNIR_CON_LINEAS')).toBeNull();
    expect(gameApi.getIncompleteLevelTwoPrerequisite('SOPA_DE_LETRAS')?.ejercicio_id).toBe('travelers');
  });

  it('disables Phaser input and windowEvents when any activity modal or dialogue is open', () => {
    const phaserGame = (component as unknown as {
      game: { input: { enabled: boolean }; config: { input?: { windowEvents?: boolean } } };
    }).game;

    expect(phaserGame.config.input?.windowEvents).toBe(false);
    expect(phaserGame.input.enabled).toBe(true);

    questService.activeActivityModal.set('level_two_activities');
    fixture.detectChanges();
    expect(phaserGame.input.enabled).toBe(false);

    questService.activeActivityModal.set('none');
    fixture.detectChanges();
    expect(phaserGame.input.enabled).toBe(true);
  });

  it('reuses an existing Level 2 progress instead of posting another start request', () => {
    const gameApi = TestBed.inject(GameApiService);
    const progress: BackendProgress = {
      progreso_id: 'progress-2',
      nivel: 'level-2',
      nivel_titulo: 'Nivel 2',
      estado: 'EN_PROGRESO',
      fecha_inicio: null,
      fecha_finalizacion: null,
      ejercicios_completados: 0,
      ejercicios_totales: 3,
    };
    gameApi.levelTwo.set({
      nivel_id: 'level-2',
      numero: 2,
      titulo: 'Nivel 2',
      descripcion: '',
      ejercicios: [],
    });
    gameApi.progresses.set([progress]);
    const post = vi.spyOn(TestBed.inject(HttpClient), 'post');
    let result: BackendProgress | undefined;

    gameApi.startLevelTwo().subscribe((value) => result = value);

    expect(result).toEqual(progress);
    expect(post).not.toHaveBeenCalled();
  });

  it('shows "Siguiente actividad:" instead of "Consejo:" on success feedback modals', () => {
    const gameService = TestBed.inject(GameService);

    gameService.showFeedback({
      title: '¡BIEN HECHO!',
      message: 'Actividad completada.',
      isSuccess: true,
      tip: 'Ahora acompaña al turista a conocer al grupo.',
    });
    fixture.detectChanges();

    const successTip = fixture.nativeElement.querySelector('.tip-box') as HTMLElement;
    expect(successTip.textContent).toContain('Siguiente actividad:');
    expect(successTip.textContent).not.toContain('Consejo:');

    gameService.showFeedback({
      title: 'Intenta otra vez',
      message: 'Incorrecto.',
      isSuccess: false,
      tip: 'Busca el pasaporte azul.',
    });
    fixture.detectChanges();

    const errorTip = fixture.nativeElement.querySelector('.tip-box') as HTMLElement;
    expect(errorTip.textContent).toContain('Consejo:');
  });

  it('closes Level 1 movement intro without auto-opening tourist dialogue', () => {
    questService.activeActivityModal.set('activity_1_intro');
    fixture.detectChanges();

    const startBtn = fixture.nativeElement.querySelector('app-activity-intro-modal .cartoon-btn') as HTMLButtonElement;
    expect(startBtn).not.toBeNull();
    startBtn.click();
    fixture.detectChanges();

    expect(questService.activeActivityModal()).toBe('none');
    expect(questService.activeDialogueNpcId()).toBeNull();
  });

  it('shows a Well Done feedback modal when the Level 1 suitcase is found before opening bag_found dialogue', () => {
    const gameService = TestBed.inject(GameService);
    const airportScene = (component as unknown as {
      airportScene: {
        suitcasePrompt: { setVisible: (visible: boolean) => void };
        suitcaseRings: Map<string, unknown>;
        completeBagSearch: (attempts: number, firstCompletion: boolean) => void;
      };
    }).airportScene;

    airportScene.suitcasePrompt = { setVisible: vi.fn() };
    airportScene.suitcaseRings = new Map();
    airportScene.completeBagSearch(1, true);
    fixture.detectChanges();

    const modal = gameService.feedbackModal();
    expect(modal).not.toBeNull();
    expect(modal?.isSuccess).toBe(true);
    expect(modal?.title).toContain('¡BIEN HECHO!');
    expect(questService.hasFoundBackpack()).toBe(true);
    expect(questService.activeDialogueNpcId()).toBeNull();

    const banner = fixture.nativeElement.querySelector('.feedback-banner h3') as HTMLElement;
    expect(banner.textContent).toContain('Well Done');

    const continueBtn = fixture.nativeElement.querySelector('app-feedback-modal .cartoon-btn') as HTMLButtonElement;
    continueBtn.click();
    fixture.detectChanges();

    expect(gameService.feedbackModal()).toBeNull();
    expect(questService.activeDialogueNpcId()).toBe('john');
    expect(questService.activeDialogueNodeId()).toBe('bag_found');
  });
});
