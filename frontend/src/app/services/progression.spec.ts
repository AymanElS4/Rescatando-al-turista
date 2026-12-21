import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GameService } from './game.service';
import { PlayerService } from './player.service';
import { QuestService } from './quest.service';
import { BackendExercise, ExerciseType, GameApiService } from './game-api.service';
import { computeMapUnlockState } from '../game/scenes/level-select.utils';
import { environment } from '../../environments/environment';

describe('Level 1 Progression, Soles, Grades & Replay', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('awards 100 Soles only once per completed level', () => {
    const player = TestBed.inject(PlayerService);
    expect(player.soles()).toBe(0);

    const first = player.awardLevelSolesOnce(1, 100);
    expect(first).toBe(true);
    expect(player.soles()).toBe(100);

    const second = player.awardLevelSolesOnce(1, 100);
    expect(second).toBe(false);
    expect(player.soles()).toBe(100);
  });

  it('allows buying and equipping paid attributes only when player has enough Soles', () => {
    const player = TestBed.inject(PlayerService);

    const failedBuy = player.purchaseOrEquipAttribute({
      id: 'head_montera',
      category: 'head',
      price: 50,
      hatValue: 'montera',
    });
    expect(failedBuy.ok).toBe(false);
    expect(failedBuy.reason).toBe('insufficient_soles');

    player.awardLevelSolesOnce(1, 100);
    const bought = player.purchaseOrEquipAttribute({
      id: 'head_montera',
      category: 'head',
      price: 50,
      hatValue: 'montera',
    });
    expect(bought.ok).toBe(true);
    expect(bought.purchased).toBe(true);
    expect(player.soles()).toBe(50);
    expect(player.isCustomizationUnlocked('head_montera')).toBe(true);

    // Re-equipping an already unlocked item costs 0 Soles
    const reEquip = player.purchaseOrEquipAttribute({
      id: 'head_montera',
      category: 'head',
      price: 50,
      hatValue: 'montera',
    });
    expect(reEquip.ok).toBe(true);
    expect(reEquip.purchased).toBe(false);
    expect(player.soles()).toBe(50);
  });

  it('calculates activity grades from attempts and records completed levels in Bitacora', () => {
    const game = TestBed.inject(GameService);

    const g1 = game.recordActivityGrade({
      levelId: 1,
      activityType: 'suitcase_search',
      title: 'Actividad 1',
      attempts: 1,
      notes: '1 intento',
    });
    expect(g1.score).toBe(20);

    const g2 = game.recordActivityGrade({
      levelId: 1,
      activityType: 'word_search',
      title: 'Actividad 2',
      attempts: 2,
      notes: '2 intentos',
    });
    expect(g2.score).toBe(17);

    const lvl = game.recordLevelCompleted(1, 'Nivel 1: Aeropuerto', 100);
    expect(lvl.solesAwarded).toBe(100);
    expect(lvl.averageScore).toBe(18.5);
    expect(game.isLevelCompleted(1)).toBe(true);
  });

  it('allows replaying the suitcase activity through the tourist dialogue even after Level 1 is completed', () => {
    const quest = TestBed.inject(QuestService);
    quest.completeModuleOne();
    expect(quest.hasFoundBackpack()).toBe(true);
    expect(quest.suitcasesVisible()).toBe(false);

    quest.replaySuitcaseActivity();
    expect(quest.hasFoundBackpack()).toBe(false);
    expect(quest.suitcasesVisible()).toBe(false);
    expect(quest.activeActivityModal()).toBe('none');
    expect(quest.activeDialogueNpcId()).toBe('john');
    expect(quest.activeDialogueNodeId()).toBe('start');
  });

  it('keeps levels 2 and 3 unlocked on the map when level 1 is reset', () => {
    const levels = [1, 2, 3, 4, 5, 6] as const;
    // Simula haber completado niveles 1 y 2, y luego haber reiniciado el nivel 1:
    // done(1) = false, done(2) = true, pero existe registro de finalización del nivel 1
    // y el progreso del nivel 2 en backend sigue DISPONIBLE/COMPLETADO.
    const unlocked = computeMapUnlockState(
      levels,
      (lvl) => lvl === 2,
      (lvl) => lvl === 1 || lvl === 2,
      (lvl) => lvl === 1 || lvl === 2 || lvl === 3,
      false,
    );

    expect(unlocked.get(1)).toBe(true);
    expect(unlocked.get(2)).toBe(true);
    expect(unlocked.get(3)).toBe(true);
    expect(unlocked.get(4)).toBe(false);

    // Incluso sin registros en memoria, la monotonicidad impide dejar nivel 2 bloqueado si nivel 3 está abierto.
    const unlockedMonotonic = computeMapUnlockState(
      levels,
      (lvl) => lvl === 2,
      () => false,
      (lvl) => lvl === 1,
      false,
    );
    expect(unlockedMonotonic.get(2)).toBe(true);
    expect(unlockedMonotonic.get(3)).toBe(true);
    expect(unlockedMonotonic.get(4)).toBe(false);
  });
});

describe('GameApiService Bitacora Multi-Level Sync', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  const makeExercise = (id: string, tipo: ExerciseType, orden: number): BackendExercise => ({
    ejercicio_id: id,
    tipo,
    orden,
    enunciado: id,
    frases_objetivo: [],
    recompensa_soles: 10,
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

  it('populates Bitacora completedLevels and multi-exercise scores across Level 1 and Level 2', () => {
    const api = TestBed.inject(GameApiService);
    const game = TestBed.inject(GameService);
    const base = environment.apiBaseUrl;

    api.loadGameData().subscribe();

    http.expectOne(`${base}/content/levels/`).flush([
      { nivel_id: 'l1', numero: 1, titulo: 'Aeropuerto', descripcion: '' },
      { nivel_id: 'l2', numero: 2, titulo: 'Hotel Familiar', descripcion: '' },
    ]);
    http.expectOne(`${base}/content/levels/l1/`).flush({
      nivel_id: 'l1',
      numero: 1,
      titulo: 'Aeropuerto',
      descripcion: '',
      ejercicios: [
        makeExercise('l1-bag', 'BUSCAR_OBJETOS', 1),
        makeExercise('l1-oral-1', 'ORAL', 2),
        makeExercise('l1-oral-2', 'ORAL', 3),
      ],
    });
    http.expectOne(`${base}/progress/levels/`).flush([
      {
        progreso_id: 'p1',
        nivel: 'l1',
        nivel_titulo: 'Aeropuerto',
        estado: 'COMPLETADO',
        fecha_inicio: '2026-01-01T10:00:00Z',
        fecha_finalizacion: '2026-01-01T10:10:00Z',
        ejercicios_completados: 3,
        ejercicios_totales: 3,
      },
      {
        progreso_id: 'p2',
        nivel: 'l2',
        nivel_titulo: 'Hotel Familiar',
        estado: 'COMPLETADO',
        fecha_inicio: '2026-01-01T10:15:00Z',
        fecha_finalizacion: '2026-01-01T10:25:00Z',
        ejercicios_completados: 2,
        ejercicios_totales: 2,
      },
    ]);
    http.expectOne(`${base}/progress/attempts/`).flush([
      {
        intento_id: 'a1',
        ejercicio: 'l1-bag',
        tipo_intento: 'BUSCAR_OBJETOS',
        fecha_hora: '2026-01-01T10:02:00Z',
        completado: true,
        es_correcto: true,
        puntuacion: 100,
        estado_sincronizacion: 'SINCRONIZADO',
        retroalimentaciones: [],
      },
      {
        intento_id: 'a2',
        ejercicio: 'l1-oral-1',
        tipo_intento: 'ORAL',
        fecha_hora: '2026-01-01T10:05:00Z',
        completado: true,
        es_correcto: true,
        puntuacion: 100,
        estado_sincronizacion: 'SINCRONIZADO',
        retroalimentaciones: [],
      },
      {
        intento_id: 'a3',
        ejercicio: 'l1-oral-2',
        tipo_intento: 'ORAL',
        fecha_hora: '2026-01-01T10:08:00Z',
        completado: true,
        es_correcto: true,
        puntuacion: 100,
        estado_sincronizacion: 'SINCRONIZADO',
        retroalimentaciones: [],
      },
      {
        intento_id: 'a4',
        ejercicio: 'l2-passport',
        tipo_intento: 'BUSCAR_OBJETOS',
        fecha_hora: '2026-01-01T10:18:00Z',
        completado: true,
        es_correcto: true,
        puntuacion: 100,
        estado_sincronizacion: 'SINCRONIZADO',
        retroalimentaciones: [],
      },
    ]);
    http.expectOne(`${base}/progress/records/`).flush([
      {
        registro_id: 'r1',
        nivel: 'l1',
        nivel_titulo: 'Aeropuerto',
        fecha_finalizacion: '2026-01-01T10:10:00Z',
        puntaje_total: 300,
        cantidad_aciertos: 3,
        cantidad_errores: 0,
        soles_ganados: 100,
      },
      {
        registro_id: 'r2',
        nivel: 'l2',
        nivel_titulo: 'Hotel Familiar',
        fecha_finalizacion: '2026-01-01T10:25:00Z',
        puntaje_total: 200,
        cantidad_aciertos: 2,
        cantidad_errores: 0,
        soles_ganados: 100,
      },
    ]);
    http.expectOne(`${base}/avatars/me/`).flush({
      avatar_id: 'av1',
      soles: 240,
      actualizado_en: '2026-01-01T10:25:00Z',
      elementos: [],
    });
    http.expectOne(`${base}/avatars/shop/`).flush([]);

    // Prefetch automático de Nivel 2 porque está desbloqueado
    http.expectOne(`${base}/content/levels/l2/`).flush({
      nivel_id: 'l2',
      numero: 2,
      titulo: 'Hotel Familiar',
      descripcion: '',
      ejercicios: [
        makeExercise('l2-passport', 'BUSCAR_OBJETOS', 1),
      ],
    });

    expect(game.completedLevels().length).toBe(2);
    expect(game.completedLevels().map((lvl) => lvl.levelId)).toEqual([1, 2]);
    expect(game.completedLevels()[0].averageScore).toBe(20);
    expect(game.completedLevels()[1].averageScore).toBe(20);

    const l1Oral = game.history().find((item) => item.levelId === 1 && item.activityType === 'listening_speaking');
    expect(l1Oral?.score).toBe(20);
    const l2Passport = game.history().find((item) => item.levelId === 2 && item.activityType === 'suitcase_search');
    expect(l2Passport).toBeTruthy();
    expect(l2Passport?.score).toBe(20);
  });
});
