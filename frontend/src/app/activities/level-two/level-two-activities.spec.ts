import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { SimpleChange, signal } from '@angular/core';
import { vi } from 'vitest';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));
import { LevelTwoPassportModalComponent } from './level-two-passport.component';
import { LevelTwoTravelersMatchingModalComponent } from './level-two-travelers-matching.component';
import { LevelTwoWordSearchModalComponent } from './level-two-word-search.component';
import { LevelTwoSpeakingModalComponent } from './level-two-speaking.component';
import { LevelTwoSequenceComponent } from './level-two-sequence.component';
import { LevelTwoDialoguePanelComponent } from './level-two-dialogue-panel.component';
import { DialogueOverlayComponent } from '../../layout/dialogue-overlay/dialogue-overlay.component';
import { startLevelTwoActivityDialogue } from '../../features/game/dialogues/level-two-flow';
import { BackendExercise, BackendLevelDetail, GameApiService } from '../../services/game-api.service';
import { SpeechService } from '../../services/speech.service';
import { AudioSynthesisService } from '../../services/audio.service';
import { AudioRecorderService } from '../../services/audio-recorder.service';
import { GameService } from '../../services/game.service';
import { QuestService } from '../../services/quest.service';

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
    finalizeLevelTwo: ReturnType<typeof vi.fn>;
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
      finalizeLevelTwo: vi.fn().mockReturnValue(of({
        registro_id: 'reg-2',
        nivel: 'lvl-2',
        nivel_titulo: 'Hotel Familiar',
        fecha_finalizacion: '',
        puntaje_total: 100,
        cantidad_aciertos: 4,
        cantidad_errores: 0,
        soles_ganados: 100,
      })),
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
        DialogueOverlayComponent,
      ],
      providers: [
        { provide: GameApiService, useValue: apiStub },
        { provide: SpeechService, useValue: { speak: vi.fn(), speakWithOwner: vi.fn(), cancel: vi.fn() } },
        { provide: AudioSynthesisService, useValue: {
          playClick: vi.fn(),
          playSuccess: vi.fn(),
          playError: vi.fn(),
          playDialogueBlip: vi.fn(),
        } },
        { provide: AudioRecorderService, useValue: recorderStub },
        { provide: GameService, useValue: {
          settings: signal({ soundEnabled: true }),
          showFeedback: vi.fn(),
        } },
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
    expect(component.passports.every((p) => p.imageUrl.includes('1366x768.png'))).toBe(true);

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
    const speak = vi.mocked(TestBed.inject(SpeechService).speakWithOwner);
    expect(speak).toHaveBeenCalledOnce();

    const nextButton = fixture.nativeElement.querySelector('.next-arrow-btn') as HTMLButtonElement;
    nextButton.click();
    fixture.detectChanges();
    expect(speak).toHaveBeenCalledTimes(2);
    (fixture.nativeElement.querySelector('.next-arrow-btn') as HTMLButtonElement).click();
    expect(completed).toHaveBeenCalledOnce();
  });

  it('Level 2 sequence advances from passport through speaking and finalizes level 2', () => {
    const fixture = TestBed.createComponent(LevelTwoSequenceComponent);
    const component = fixture.componentInstance;
    component.open = true;
    component.ngOnChanges({ open: new SimpleChange(false, true, true) });
    expect(component.activeActivity()).toBe('passport');
    component.advanceTo('travelers');
    expect(component.activeActivity()).toBe('travelers');
    component.advanceTo('word_search');
    expect(component.activeActivity()).toBe('word_search');
    component.advanceTo('speaking');
    expect(component.activeActivity()).toBe('speaking');
    const closed = vi.fn();
    component.closed.subscribe(closed);
    component.finish();
    expect(component.activeActivity()).toBe('none');
    expect(closed).toHaveBeenCalledOnce();
    expect(apiStub.finalizeLevelTwo).toHaveBeenCalledOnce();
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

  it('Travelers matching activity transitions reception -> group -> matching and handles pairs', () => {
    const fixture = TestBed.createComponent(LevelTwoTravelersMatchingModalComponent);
    const component = fixture.componentInstance;
    const quest = TestBed.inject(QuestService);
    component.open = true;
    component.ngOnChanges({ open: new SimpleChange(false, true, true) });
    expect(component.phase()).toBe('intro_reception');
    expect(component.dialogues.introReception[0].speaker).toBe('Recepcionista');
    expect(quest.levelTwoStage()).toBe('reception');

    component.advanceToGroupIntro();
    expect(component.phase()).toBe('intro_group');
    expect(quest.levelTwoStage()).toBe('group');
    expect(component.dialogues.introGroup.some((l) => l.speaker === 'Leo')).toBe(true);
    expect(component.dialogues.introGroup.some((l) => l.speaker === 'Mateo')).toBe(true);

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

    const matrix = component.activeMatrix();
    const musicRow = matrix.findIndex((row) => {
      const joined = row.join('');
      return joined === 'MUSIC' || joined === 'CISUM';
    });
    expect(musicRow).toBeGreaterThanOrEqual(0);
    const wrongRow = musicRow === 0 ? 1 : 0;

    // Incorrect click line on the other row
    component.onCellClick(wrongRow, 0);
    component.onCellClick(wrongRow, 2);
    expect(component.feedbackMessage()).toContain('no coincide');
    expect(component.foundWords().length).toBe(0);

    // Correct click line on the row containing MUSIC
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
    component.onCellClick(musicRow, 0);
    component.onCellClick(musicRow, 4);
    expect(component.foundWords()).toEqual(['MUSIC']);
    expect(component.phase()).toBe('completed');
    expect(apiStub.submitAttempt).toHaveBeenCalledWith(expect.objectContaining({
      ejercicio: 'ex-3',
      matriz: matrix,
    }));
  });

  it('Speaking activity switches camera shot, handles retry, approval, and network errors', async () => {
    const fixture = TestBed.createComponent(LevelTwoSpeakingModalComponent);
    const component = fixture.componentInstance;
    const quest = TestBed.inject(QuestService);
    component.open = true;
    component.ngOnChanges({ open: new SimpleChange(false, true, true) });
    expect(quest.levelTwoCameraShot()).toBe('general');
    component.startTurns();
    expect(component.phase()).toBe('turns');
    expect(quest.levelTwoCameraShot()).toBe('medium');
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
    expect(quest.levelTwoCameraShot()).toBe('general');
  });

  it('Passport activity also supports SELECCION exercises from backend', () => {
    const selectionPassport: BackendExercise = {
      ejercicio_id: 'ex-sel-1',
      tipo: 'SELECCION',
      orden: 1,
      enunciado: "Select the tourist's passport at the hotel reception.",
      frases_objetivo: [],
      recompensa_soles: 10,
      instruccion: 'Elige el pasaporte correcto en la recepción.',
      obligatorio: true,
      contenido: { actividad: 'recepcion_pasaporte', color_correcto_provisional: 'blue' },
      idioma: 'en',
      introduccion_titulo: '',
      introduccion_contenido: '',
      objetivo_aprendizaje: '',
      introduccion_recurso_visual: '',
      opciones: [
        { opcion_id: 'opt-blue', texto: 'Pasaporte azul', explicacion_es: 'Yes, that’s the one!' },
        { opcion_id: 'opt-yellow', texto: 'Pasaporte amarillo', explicacion_es: "No, that's not my passport." },
        { opcion_id: 'opt-red', texto: 'Pasaporte rojo', explicacion_es: 'That passport isn’t mine.' },
      ],
      audios: [],
    };
    const detail = apiStub.levelTwo()!;
    apiStub.levelTwo.set({
      ...detail,
      ejercicios: [selectionPassport, ...detail.ejercicios.slice(1)],
    });
    apiStub.levelTwoExerciseByType = (type: string, order?: number) =>
      apiStub.levelTwo()!.ejercicios.find((e) => e.tipo === type && (order === undefined || e.orden === order)) ?? null;

    const fixture = TestBed.createComponent(LevelTwoPassportModalComponent);
    const component = fixture.componentInstance;
    component.open = true;
    component.skipDialoguePhases = true;
    component.ngOnChanges({ open: new SimpleChange(false, true, true) });
    fixture.detectChanges();

    expect(component.phase()).toBe('search');
    expect(component.hasPassportExercise()).toBe(true);
    expect(component.introLines().some((l) => l.text.includes('blue'))).toBe(true);

    const completed = vi.fn();
    component.completedActivity.subscribe(completed);

    apiStub.submitAttempt.mockReturnValueOnce(of({
      intento_id: 'i-sel-1',
      ejercicio: 'ex-sel-1',
      tipo_intento: 'SELECCION',
      fecha_hora: '',
      completado: true,
      es_correcto: true,
      puntuacion: 100,
      estado_sincronizacion: 'SINCRONIZADO',
      retroalimentaciones: [],
    }));
    const bluePassport = component.passports.find((p) => p.id === 'blue')!;
    component.inspectPassport(component.exercise()!, '', bluePassport);

    expect(apiStub.submitAttempt).toHaveBeenCalledWith({
      ejercicio: 'ex-sel-1',
      opcion_seleccionada: 'opt-blue',
    });
    expect(completed).toHaveBeenCalledOnce();
  });

  it('Level 2 scene dialogues render in full overlay style with character portraits and start map search on completion', () => {
    const quest = TestBed.inject(QuestService);
    const overlayFixture = TestBed.createComponent(DialogueOverlayComponent);
    const overlay = overlayFixture.componentInstance;

    startLevelTwoActivityDialogue(quest, TestBed.inject(GameApiService), 'passport');
    overlayFixture.detectChanges();

    expect(quest.levelTwoCameraShot()).toBe('medium');
    expect(overlay.hasDialogue()).toBe(true);
    expect(overlay.currentSpeaker()).toBe('Turista');
    expect(overlay.currentPortraitSrc()).toContain('turista_portrait.png');

    // Advance to Receptionist line (index 2)
    overlay.advanceManual();
    overlay.advanceManual();
    expect(overlay.currentSpeaker()).toBe('Recepcionista');
    expect(overlay.currentPortraitSrc()).toContain('recepcionista_hotel.png');
    expect(overlay.isGuideSpeaker()).toBe(false);

    // Advance remaining lines to complete dialogue and enable map passport search
    overlay.advanceManual();
    overlay.advanceManual();
    overlay.advanceManual();

    expect(quest.activeLevelTwoDialogue()).toBeNull();
    expect(quest.levelTwoCameraShot()).toBe('general');
    expect(quest.activeActivityModal()).toBe('none');
    expect(quest.levelTwoPassportsVisible()).toBe(true);
    expect(quest.hasFoundLevelTwoPassport()).toBe(false);
  });

  it('cancels dialogue speech when the dialogue closes or its overlay is destroyed', () => {
    const quest = TestBed.inject(QuestService);
    const speech = vi.mocked(TestBed.inject(SpeechService));
    const overlayFixture = TestBed.createComponent(DialogueOverlayComponent);

    startLevelTwoActivityDialogue(quest, TestBed.inject(GameApiService), 'passport');
    overlayFixture.detectChanges();

    speech.cancel.mockClear();
    quest.closeLevelTwoDialogue();
    overlayFixture.detectChanges();

    expect(speech.cancel).toHaveBeenCalledOnce();

    speech.cancel.mockClear();
    overlayFixture.destroy();

    expect(speech.cancel).toHaveBeenCalledOnce();
  });

  it('Level 2 activity modals match Level 1 visual structure and titles', () => {
    const speakingFixture = TestBed.createComponent(LevelTwoSpeakingModalComponent);
    speakingFixture.componentInstance.open = true;
    speakingFixture.componentInstance.ngOnChanges({ open: new SimpleChange(false, true, true) });
    speakingFixture.componentInstance.startTurns();
    speakingFixture.detectChanges();

    const speakingEl = speakingFixture.nativeElement as HTMLElement;
    expect(speakingEl.querySelector('.lvl1-bg-blur')).not.toBeNull();
    expect(speakingEl.querySelector('.guide-portrait-frame')).not.toBeNull();
    expect(speakingEl.querySelector('#l2-speaking-title')?.textContent).toContain('Speaking • Tú eres el Guía');
    expect(speakingEl.querySelector('.mic-cartoon-btn')).not.toBeNull();
    expect(speakingEl.querySelector('.phrase-phonetic')?.textContent).toContain('FARM-haus');
    expect(speakingEl.querySelector('.phrase-es')?.textContent).toContain('Te recomiendo visitar la granja local.');

    const wsFixture = TestBed.createComponent(LevelTwoWordSearchModalComponent);
    wsFixture.componentInstance.open = true;
    wsFixture.componentInstance.phase.set('puzzle');
    wsFixture.detectChanges();

    const wsEl = wsFixture.nativeElement as HTMLElement;
    expect(wsEl.querySelector('.lvl1-bg-blur')).not.toBeNull();
    expect(wsEl.querySelector('#l2-ws-title')?.textContent).toContain('Sopa de Letras');
    expect(wsEl.querySelector('.progress-chip')?.textContent).toContain('0 / 1');
    expect(wsEl.querySelector('.audio-pill-btn')).not.toBeNull();
  });

  it('Level 2 Speaking and Sequence trigger GameService feedback modals on retry and completion', async () => {
    const gameService = TestBed.inject(GameService);
    const showFeedback = vi.mocked(gameService.showFeedback);

    const speakingFixture = TestBed.createComponent(LevelTwoSpeakingModalComponent);
    const speaking = speakingFixture.componentInstance;
    speaking.open = true;
    speaking.ngOnChanges({ open: new SimpleChange(false, true, true) });
    speaking.startTurns();
    speakingFixture.detectChanges();

    apiStub.evaluateSpeech.mockReturnValueOnce(of({
      intento_id: 'i-retry',
      resultado_id: 'res-retry',
      frase_objetivo: 'I recommend visiting the local farmhouse',
      frases_objetivo: ['I recommend visiting the local farmhouse'],
      transcripcion: 'hello',
      puntuacion_coincidencia: 15,
      creado: true,
      completado: false,
      es_correcto: false,
      soles_ganados: 0,
      retroalimentaciones: [],
    }));
    await speaking.startRecording();
    await speaking.stopRecording();
    expect(showFeedback).toHaveBeenLastCalledWith(expect.objectContaining({
      title: 'REINTENTO NECESARIO',
      isSuccess: false,
    }));

    const seqFixture = TestBed.createComponent(LevelTwoSequenceComponent);
    const seq = seqFixture.componentInstance;
    seq.useSceneDialogues = true;
    seq.handleCompleted('passport');
    expect(showFeedback).toHaveBeenLastCalledWith(expect.objectContaining({
      title: '¡BIEN HECHO! • Pasaporte encontrado',
      isSuccess: true,
    }));
  });
});
