import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { SimpleChange, signal } from '@angular/core';
import { LevelTwoPassportModalComponent } from './level-two-passport.component';
import { LevelTwoTravelersMatchingModalComponent } from './level-two-travelers-matching.component';
import { LevelTwoWordSearchModalComponent } from './level-two-word-search.component';
import { LevelTwoSpeakingModalComponent } from './level-two-speaking.component';
import { LevelTwoSequenceComponent } from './level-two-sequence.component';
import { LevelTwoDialoguePanelComponent } from './level-two-dialogue-panel.component';
import { BackendExercise, BackendLevelDetail, GameApiService } from '../../services/game-api.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { AudioRecorderService } from '../../services/audio-recorder.service';
import { GameService } from '../../services/game.service';

function makeLevelTwoDetail(): BackendLevelDetail {
  const passport: BackendExercise = {
    ejercicio_id: 'ex-1',
    tipo: 'BUSCAR_OBJETOS',
    orden: 1,
    enunciado: "Find the tourist's blue passport on the hotel reception counter.",
    frases_objetivo: [],
    recompensa_soles: 10,
    instruccion: 'Encuentra el pasaporte',
    obligatorio: true,
    contenido: {},
    idioma: 'en',
    introduccion_titulo: '',
    introduccion_contenido: '',
    objetivo_aprendizaje: '',
    introduccion_recurso_visual: '',
    opciones: [],
    audios: [],
    busqueda_objetos: {
      escena_recurso: 'hotel-reception-counter',
      objetos: [
        { objeto_id: 'obj-passport', nombre: 'Pasaporte del turista', pista: 'Revisa el mostrador', recurso_visual: '', orden: 1 },
      ],
    },
  };

  const travelers: BackendExercise = {
    ejercicio_id: 'ex-2',
    tipo: 'UNIR_CON_LINEAS',
    orden: 2,
    enunciado: 'Match travelers',
    frases_objetivo: [],
    recompensa_soles: 10,
    instruccion: 'Une viajeros',
    obligatorio: true,
    contenido: {},
    idioma: 'en',
    introduccion_titulo: '',
    introduccion_contenido: '',
    objetivo_aprendizaje: '',
    introduccion_recurso_visual: '',
    opciones: [],
    audios: [],
    unir_lineas: {
      mezclar_elementos: true,
      enunciados: [
        { enunciado_union_id: 's-1', texto: 'Leo', audio: null, orden: 1 },
        { enunciado_union_id: 's-2', texto: 'Emma', audio: null, orden: 2 },
      ],
      elementos: [
        { elemento_id: 'p-1', categoria: 'PERSONAJE', contenido: 'Leo', traduccion: '', recurso_visual: '', orden: 1 },
        { elemento_id: 'p-2', categoria: 'PERSONAJE', contenido: 'Emma', traduccion: '', recurso_visual: '', orden: 2 },
        { elemento_id: 'c-1', categoria: 'PAIS', contenido: 'Brazil / Brazilian', traduccion: '', recurso_visual: '', orden: 1 },
        { elemento_id: 'c-2', categoria: 'PAIS', contenido: 'Japan / Japanese', traduccion: '', recurso_visual: '', orden: 2 },
      ],
    },
  };

  const wordSearch: BackendExercise = {
    ejercicio_id: 'ex-3',
    tipo: 'SOPA_DE_LETRAS',
    orden: 3,
    enunciado: 'Hobbies',
    frases_objetivo: [],
    recompensa_soles: 10,
    instruccion: 'Find hobbies',
    obligatorio: true,
    contenido: {},
    idioma: 'en',
    introduccion_titulo: '',
    introduccion_contenido: '',
    objetivo_aprendizaje: '',
    introduccion_recurso_visual: '',
    opciones: [],
    audios: [],
    sopa_letras: {
      filas: 2,
      columnas: 5,
      matriz: [
        ['M', 'U', 'S', 'I', 'C'],
        ['X', 'Y', 'Z', 'A', 'B'],
      ],
      palabras: [
        { palabra_id: 'w-1', palabra: 'MUSIC', traduccion: 'Música', pista: 'Sonido', recurso_visual: '', orden: 1 },
      ],
    },
  };

  const speaking1: BackendExercise = {
    ejercicio_id: 'ex-4',
    tipo: 'ORAL',
    orden: 4,
    enunciado: 'I recommend visiting the local farmhouse',
    frases_objetivo: ['I recommend visiting the local farmhouse'],
    recompensa_soles: 10,
    instruccion: 'Leo',
    obligatorio: true,
    contenido: { viajero: 'Leo', preferencia: 'I’d like to see farm animals, like cows or horses' },
    idioma: 'en',
    introduccion_titulo: '',
    introduccion_contenido: '',
    objetivo_aprendizaje: '',
    introduccion_recurso_visual: '',
    opciones: [],
    audios: [],
  };

  return {
    nivel_id: 'lvl-2',
    numero: 2,
    titulo: 'Hotel Familiar',
    descripcion: 'Nivel 2',
    ejercicios: [passport, travelers, wordSearch, speaking1],
  };
}

describe('Level 2 isolated activities', () => {
  let apiStub: {
    levelTwo: ReturnType<typeof signal<BackendLevelDetail | null>>;
    levelTwoExerciseByType: (type: string, order?: number) => BackendExercise | null;
    submitAttempt: ReturnType<typeof vi.fn>;
    evaluateSpeech: ReturnType<typeof vi.fn>;
    getErrorMessage: ReturnType<typeof vi.fn>;
  };
  let recorderStub: {
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    const detail = makeLevelTwoDetail();
    apiStub = {
      levelTwo: signal<BackendLevelDetail | null>(detail),
      levelTwoExerciseByType: (type: string, order?: number) =>
        detail.ejercicios.find((e) => e.tipo === type && (order === undefined || e.orden === order)) ?? null,
      submitAttempt: vi.fn(),
      evaluateSpeech: vi.fn(),
      getErrorMessage: vi.fn((err) => (err instanceof Error ? err.message : 'Error de red')),
    };
    recorderStub = {
      start: vi.fn().mockResolvedValue(undefined),
      stop: vi.fn().mockResolvedValue(new Blob(['wav'], { type: 'audio/wav' })),
      cancel: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [
        LevelTwoPassportModalComponent,
        LevelTwoTravelersMatchingModalComponent,
        LevelTwoWordSearchModalComponent,
        LevelTwoSpeakingModalComponent,
        LevelTwoSequenceComponent,
        LevelTwoDialoguePanelComponent,
      ],
      providers: [
        { provide: GameApiService, useValue: apiStub },
        { provide: SpeechService, useValue: { speak: vi.fn() } },
        { provide: AudioSynthesisService, useValue: {
          playClick: vi.fn(),
          playSuccess: vi.fn(),
          playError: vi.fn(),
          playDialogueBlip: vi.fn(),
        } },
        { provide: AudioRecorderService, useValue: recorderStub },
        { provide: GameService, useValue: { settings: signal({ soundEnabled: true }) } },
      ],
    });
  });

  it('Passport object search activity handles incorrect and correct coordinates', () => {
    const fixture: ComponentFixture<LevelTwoPassportModalComponent> = TestBed.createComponent(LevelTwoPassportModalComponent);
    const component = fixture.componentInstance;
    component.open = true;
    component.phase.set('search');
    fixture.detectChanges();

    apiStub.submitAttempt.mockReturnValueOnce(of({
      intento_id: 'i-1',
      ejercicio: 'ex-1',
      tipo_intento: 'BUSCAR_OBJETOS',
      fecha_hora: '',
      completado: false,
      es_correcto: false,
      puntuacion: 0,
      estado_sincronizacion: 'SINCRONIZADO',
      retroalimentaciones: [{ retroalimentacion_id: 'r-1', tipo: 'INCORRECTA', mensaje_es: 'No', explicacion: '' }],
    }));

    const ex = component.exercise()!;
    const redPassport = component.passports.find((p) => p.id === 'red')!;
    const bluePassport = component.passports.find((p) => p.id === 'blue')!;

    component.inspectPassport(ex, 'obj-passport', redPassport);
    expect(apiStub.submitAttempt).toHaveBeenCalledWith({
      ejercicio: 'ex-1',
      objetos_encontrados: [{ objeto_id: 'obj-passport', x: 0.7, y: 0.5 }],
    });

    expect(component.feedbackMessage()).toContain("No, that's not my passport.");
    expect(component.phase()).toBe('search');

    apiStub.submitAttempt.mockReturnValueOnce(of({
      intento_id: 'i-2',
      ejercicio: 'ex-1',
      tipo_intento: 'BUSCAR_OBJETOS',
      fecha_hora: '',
      completado: true,
      es_correcto: true,
      puntuacion: 100,
      estado_sincronizacion: 'SINCRONIZADO',
      retroalimentaciones: [],
    }));
    component.inspectPassport(ex, 'obj-passport', bluePassport);
    expect(apiStub.submitAttempt).toHaveBeenLastCalledWith({
      ejercicio: 'ex-1',
      objetos_encontrados: [{ objeto_id: 'obj-passport', x: 0.3, y: 0.5 }],
    });
    expect(component.phase()).toBe('completed');
  });

  it('Passport intro uses the configured backend color and emits completion', () => {
    const fixture = TestBed.createComponent(LevelTwoPassportModalComponent);
    const component = fixture.componentInstance;
    const completed = vi.fn();
    component.completedActivity.subscribe(completed);

    expect(component.introLines().some((line) => line.text.includes('blue'))).toBe(true);
    expect(component.receptionBackground).toContain('recepcion_hotel_1366x768.png');

    component.finishActivity();
    expect(completed).toHaveBeenCalledOnce();
  });

  it('Level 2 dialogues speak each new line once', () => {
    const fixture = TestBed.createComponent(LevelTwoDialoguePanelComponent);
    const completed = vi.fn();
    fixture.componentInstance.completed.subscribe(completed);
    fixture.componentRef.setInput('lines', [
      { speaker: 'Turista', initials: 'T', text: 'Welcome.' },
      { speaker: 'Turista', initials: 'T', text: 'Let us begin.' },
    ]);

    fixture.detectChanges();
    fixture.detectChanges();
    const speak = vi.mocked(TestBed.inject(SpeechService).speak);
    expect(speak).toHaveBeenCalledOnce();

    const nextButton = fixture.nativeElement.querySelector('.next-arrow-btn') as HTMLButtonElement;
    nextButton.click();
    fixture.detectChanges();
    expect(speak).toHaveBeenCalledTimes(2);
    (fixture.nativeElement.querySelector('.next-arrow-btn') as HTMLButtonElement).click();
    expect(completed).toHaveBeenCalledOnce();
  });

  it('Level 2 sequence advances from passport through word search and ends there', () => {
    const fixture = TestBed.createComponent(LevelTwoSequenceComponent);
    const component = fixture.componentInstance;
    component.open = true;
    component.ngOnChanges({ open: new SimpleChange(false, true, true) });
    expect(component.activeActivity()).toBe('passport');
    component.advanceTo('travelers');
    expect(component.activeActivity()).toBe('travelers');
    component.advanceTo('word_search');
    expect(component.activeActivity()).toBe('word_search');
    const closed = vi.fn();
    component.closed.subscribe(closed);
    component.finish();
    expect(component.activeActivity()).toBe('none');
    expect(closed).toHaveBeenCalledOnce();
  });

  it('Level 2 activity menu can open a later activity after its prerequisites', () => {
    const fixture = TestBed.createComponent(LevelTwoSequenceComponent);
    const component = fixture.componentInstance;
    component.startAt = 'travelers';
    component.open = true;
    component.ngOnChanges({
      open: new SimpleChange(false, true, true),
      startAt: new SimpleChange('passport', 'travelers', true),
    });

    expect(component.activeActivity()).toBe('travelers');
  });

  it('Travelers matching activity handles incorrect and correct pairs', () => {
    const fixture = TestBed.createComponent(LevelTwoTravelersMatchingModalComponent);
    const component = fixture.componentInstance;
    component.open = true;
    component.phase.set('matching');
    fixture.detectChanges();

    const ex = component.exercise()!;
    component.selectTraveler('p-1');
    component.assignCountry('c-2');
    component.selectTraveler('p-2');
    component.assignCountry('c-1');

    apiStub.submitAttempt.mockReturnValueOnce(of({
      intento_id: 'i-3',
      ejercicio: 'ex-2',
      tipo_intento: 'UNIR_CON_LINEAS',
      fecha_hora: '',
      completado: false,
      es_correcto: false,
      puntuacion: 0,
      estado_sincronizacion: 'SINCRONIZADO',
      retroalimentaciones: [],
    }));
    component.submitMatchings(ex);
    expect(component.feedbackMessage()).toBe('I think they’re not from that country…');
    expect(component.phase()).toBe('matching');

    apiStub.submitAttempt.mockReturnValueOnce(of({
      intento_id: 'i-4',
      ejercicio: 'ex-2',
      tipo_intento: 'UNIR_CON_LINEAS',
      fecha_hora: '',
      completado: true,
      es_correcto: true,
      puntuacion: 100,
      estado_sincronizacion: 'SINCRONIZADO',
      retroalimentaciones: [],
    }));
    component.submitMatchings(ex);
    expect(component.phase()).toBe('completed');
  });

  it('Matching cards resolve the provided portrait for every traveler', () => {
    const component = TestBed.createComponent(LevelTwoTravelersMatchingModalComponent).componentInstance;

    expect(component.travelerImage('Leo')).toContain('tourist_leo.png');
    expect(component.travelerImage('Emma')).toContain('tourist_ema.png');
    expect(component.travelerImage('Daniel')).toContain('tourist_daniel.png');
    expect(component.travelerImage('Sophie')).toContain('tourist_sophie.png');
    expect(component.travelerImage('Mateo')).toContain('tourist_mateo.png');
  });

  it('Word search activity validates incorrect selection and submits complete puzzle', () => {
    const fixture = TestBed.createComponent(LevelTwoWordSearchModalComponent);
    const component = fixture.componentInstance;
    component.open = true;
    component.phase.set('puzzle');
    fixture.detectChanges();

    // Incorrect click line on row 1 (XYZ)
    component.onCellClick(1, 0);
    component.onCellClick(1, 2);
    expect(component.feedbackMessage()).toContain('no coincide');
    expect(component.foundWords().length).toBe(0);

    // Correct click line on row 0 (MUSIC)
    apiStub.submitAttempt.mockReturnValueOnce(of({
      intento_id: 'i-5',
      ejercicio: 'ex-3',
      tipo_intento: 'SOPA_DE_LETRAS',
      fecha_hora: '',
      completado: true,
      es_correcto: true,
      puntuacion: 100,
      estado_sincronizacion: 'SINCRONIZADO',
      retroalimentaciones: [],
    }));
    component.onCellClick(0, 0);
    component.onCellClick(0, 4);
    expect(component.foundWords()).toEqual(['MUSIC']);
    expect(component.phase()).toBe('completed');
  });

  it('Speaking activity handles retry, approval, and network errors', async () => {
    const fixture = TestBed.createComponent(LevelTwoSpeakingModalComponent);
    const component = fixture.componentInstance;
    component.open = true;
    component.phase.set('turns');
    fixture.detectChanges();

    // Retry case
    apiStub.evaluateSpeech.mockReturnValueOnce(of({
      intento_id: 'i-6',
      resultado_id: 'res-1',
      frase_objetivo: 'I recommend visiting the local farmhouse',
      frases_objetivo: ['I recommend visiting the local farmhouse'],
      transcripcion: 'hello',
      puntuacion_coincidencia: 20,
      creado: true,
      completado: false,
      es_correcto: false,
      soles_ganados: 0,
      retroalimentaciones: [],
    }));
    await component.startRecording();
    await component.stopRecording();
    expect(component.evaluationResult()?.passed).toBe(false);
    expect(component.phase()).toBe('turns');

    // Network error case
    apiStub.evaluateSpeech.mockReturnValueOnce(throwError(() => new Error('Sin conexión')));
    await component.startRecording();
    await component.stopRecording();
    expect(component.submissionError()).toBe('Sin conexión');

    // Approval case
    apiStub.evaluateSpeech.mockReturnValueOnce(of({
      intento_id: 'i-7',
      resultado_id: 'res-2',
      frase_objetivo: 'I recommend visiting the local farmhouse',
      frases_objetivo: ['I recommend visiting the local farmhouse'],
      transcripcion: 'i recommend visiting the local farmhouse',
      puntuacion_coincidencia: 100,
      creado: true,
      completado: true,
      es_correcto: true,
      soles_ganados: 10,
      retroalimentaciones: [],
    }));
    await component.startRecording();
    await component.stopRecording();
    expect(component.evaluationResult()?.passed).toBe(true);
    component.advanceTurn();
    expect(component.phase()).toBe('completed');
  });
});
