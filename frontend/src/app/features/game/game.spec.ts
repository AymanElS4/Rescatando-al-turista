import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { QuestService } from '../../services/quest.service';
import {
  BackendAttempt,
  BackendExercise,
  GameApiService,
  ExerciseType,
} from '../../services/game-api.service';
import { PhaserGameComponent } from './game';
import { of } from 'rxjs';
import { vi } from 'vitest';

vi.mock('phaser', () => {
  const phaserMock = {
    AUTO: 'AUTO',
    Scale: { FIT: 'FIT', CENTER_BOTH: 'CENTER_BOTH' },
    Scene: class {},
    Game: class {
      events = { once: vi.fn() };
      sound = { mute: false, volume: 1 };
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
});
