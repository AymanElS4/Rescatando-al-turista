import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GameService } from './game.service';
import { PlayerService } from './player.service';
import { QuestService } from './quest.service';
import { BackendExercise, ExerciseType, GameApiService } from './game-api.service';
import { computeMapUnlockState } from '../game/scenes/level-select.utils';
import { BURNED_LEVELS } from '../data/burned-levels.data';
import { correctSubmission } from '../testing/burned-solutions';
import { firstValueFrom } from 'rxjs';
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

  it('locks levels 2 through 6 on the map when an earlier level is reset', () => {
    const levels = [1, 2, 3, 4, 5, 6] as const;

    // Al completar niveles 1 y 2, quedan desbloqueados 1, 2 y 3.
    const unlockedInitial = computeMapUnlockState(
      levels,
      (lvl) => lvl === 1 || lvl === 2,
      false,
    );
    expect(unlockedInitial.get(1)).toBe(true);
    expect(unlockedInitial.get(2)).toBe(true);
    expect(unlockedInitial.get(3)).toBe(true);
    expect(unlockedInitial.get(4)).toBe(false);

    // Si se reinicia el nivel 1 (done(1) = false), los niveles 2..6 vuelven a bloquearse,
    // incluso si existiera algún estado previo completado en el nivel 2.
    const unlockedAfterLevel1Reset = computeMapUnlockState(
      levels,
      (lvl) => lvl === 2,
      false,
    );
    expect(unlockedAfterLevel1Reset.get(1)).toBe(true);
    expect(unlockedAfterLevel1Reset.get(2)).toBe(false);
    expect(unlockedAfterLevel1Reset.get(3)).toBe(false);
    expect(unlockedAfterLevel1Reset.get(4)).toBe(false);
    expect(unlockedAfterLevel1Reset.get(5)).toBe(false);
    expect(unlockedAfterLevel1Reset.get(6)).toBe(false);

    // Si se reinicia el nivel 2 (nivel 1 sigue completado), nivel 2 sigue abierto y 3..6 se bloquean.
    const unlockedAfterLevel2Reset = computeMapUnlockState(
      levels,
      (lvl) => lvl === 1,
      false,
    );
    expect(unlockedAfterLevel2Reset.get(1)).toBe(true);
    expect(unlockedAfterLevel2Reset.get(2)).toBe(true);
    expect(unlockedAfterLevel2Reset.get(3)).toBe(false);
    expect(unlockedAfterLevel2Reset.get(4)).toBe(false);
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

  function loadCompletedLevelsOneAndTwo(api: GameApiService) {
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
      ejercicios: [makeExercise('l1-bag', 'BUSCAR_OBJETOS', 1)],
    });
    http.expectOne(`${base}/progress/levels/`).flush([
      {
        progreso_id: 'p1',
        nivel: 'l1',
        nivel_titulo: 'Aeropuerto',
        estado: 'COMPLETADO',
        fecha_inicio: '2026-01-01T10:00:00Z',
        fecha_finalizacion: '2026-01-01T10:10:00Z',
        ejercicios_completados: 1,
        ejercicios_totales: 1,
        recompensa_otorgada: true,
      },
      {
        progreso_id: 'p2',
        nivel: 'l2',
        nivel_titulo: 'Hotel Familiar',
        estado: 'COMPLETADO',
        fecha_inicio: '2026-01-01T10:15:00Z',
        fecha_finalizacion: '2026-01-01T10:25:00Z',
        ejercicios_completados: 1,
        ejercicios_totales: 1,
        recompensa_otorgada: true,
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
        puntaje_total: 100,
        cantidad_aciertos: 1,
        cantidad_errores: 0,
        soles_ganados: 100,
      },
      {
        registro_id: 'r2',
        nivel: 'l2',
        nivel_titulo: 'Hotel Familiar',
        fecha_finalizacion: '2026-01-01T10:25:00Z',
        puntaje_total: 100,
        cantidad_aciertos: 1,
        cantidad_errores: 0,
        soles_ganados: 100,
      },
    ]);
    http.expectOne(`${base}/avatars/me/`).flush({
      avatar_id: 'av1',
      soles: 220,
      actualizado_en: '2026-01-01T10:25:00Z',
      elementos: [],
    });
    http.expectOne(`${base}/avatars/shop/`).flush([]);
    http.expectOne(`${base}/content/levels/l2/`).flush({
      nivel_id: 'l2',
      numero: 2,
      titulo: 'Hotel Familiar',
      descripcion: '',
      ejercicios: [makeExercise('l2-passport', 'BUSCAR_OBJETOS', 1)],
    });
  }

  it('clears Bitacora history and locks subsequent levels when resetting Level 1 or Level 2', () => {
    const api = TestBed.inject(GameApiService);
    const game = TestBed.inject(GameService);
    const base = environment.apiBaseUrl;

    loadCompletedLevelsOneAndTwo(api);
    expect(game.completedLevels().map((lvl) => lvl.levelId)).toEqual([1, 2]);
    expect(game.history().map((item) => item.levelId)).toEqual([2, 1]);
    expect(game.modules().filter((m) => m.isUnlocked).map((m) => m.id)).toEqual([1, 2, 3]);

    // Reiniciar Nivel 2: conserva Nivel 1 en Bitácora, limpia Nivel 2 y bloquea Nivel 3+
    api.resetLevelTwo().subscribe();
    http.expectOne(`${base}/progress/levels/l2/reset/`).flush({
      reinicio: { fecha_reinicio: '2026-01-01T11:00:00Z' },
      progreso: {
        progreso_id: 'p2',
        nivel: 'l2',
        nivel_titulo: 'Hotel Familiar',
        estado: 'DISPONIBLE',
        fecha_inicio: null,
        fecha_finalizacion: null,
        fecha_reinicio: '2026-01-01T11:00:00Z',
        ejercicios_completados: 0,
        ejercicios_totales: 1,
        recompensa_otorgada: true,
      },
    });

    expect(game.completedLevels().map((lvl) => lvl.levelId)).toEqual([1]);
    expect(game.history().map((item) => item.levelId)).toEqual([1]);
    expect(game.modules().filter((m) => m.isUnlocked).map((m) => m.id)).toEqual([1, 2]);
    expect(api.isLevelCurrentlyCompleted(1)).toBe(true);
    expect(api.isLevelCurrentlyCompleted(2)).toBe(false);
    expect(api.hasClaimedLevelReward(2)).toBe(true);

    // Reiniciar Nivel 1: limpia toda la Bitácora y bloquea niveles 2..6
    api.resetLevel().subscribe();
    http.expectOne(`${base}/progress/levels/l1/reset/`).flush({
      reinicio: { fecha_reinicio: '2026-01-01T12:00:00Z' },
      progreso: {
        progreso_id: 'p1',
        nivel: 'l1',
        nivel_titulo: 'Aeropuerto',
        estado: 'DISPONIBLE',
        fecha_inicio: null,
        fecha_finalizacion: null,
        fecha_reinicio: '2026-01-01T12:00:00Z',
        ejercicios_completados: 0,
        ejercicios_totales: 1,
        recompensa_otorgada: true,
      },
    });

    expect(game.completedLevels()).toEqual([]);
    expect(game.history()).toEqual([]);
    expect(game.modules().filter((m) => m.isUnlocked).map((m) => m.id)).toEqual([1]);
    expect(api.hasClaimedLevelReward(1)).toBe(true);
  });

  it('clears burned Level 3 Bitacora and locks Level 4 when resetting Level 3 or Level 1', async () => {
    const api = TestBed.inject(GameApiService);
    const game = TestBed.inject(GameService);
    const base = environment.apiBaseUrl;

    loadCompletedLevelsOneAndTwo(api);

    // Completar Nivel 3 quemado
    await firstValueFrom(api.startLevelByNumber(3));
    const l3Exercises = BURNED_LEVELS[3].nivel.ejercicios
      .filter((ex) => ex.obligatorio)
      .sort((a, b) => a.orden - b.orden);
    for (const ex of l3Exercises) {
      await firstValueFrom(api.submitAttempt(correctSubmission(3, ex)));
    }
    await firstValueFrom(api.finalizeLevelByNumber(3));
    // Limpiar requests de sync en segundo plano
    http.match(() => true).forEach((req) => req.error(new ProgressEvent('error'), { status: 0 }));

    expect(game.completedLevels().map((lvl) => lvl.levelId)).toEqual([1, 2, 3]);
    expect(game.history().some((item) => item.levelId === 3)).toBe(true);
    expect(game.modules().filter((m) => m.isUnlocked).map((m) => m.id)).toEqual([1, 2, 3, 4]);

    // Reiniciar Nivel 3: borra Nivel 3 de la Bitácora y bloquea Nivel 4
    await firstValueFrom(api.resetLevelByNumber(3));
    expect(game.completedLevels().map((lvl) => lvl.levelId)).toEqual([1, 2]);
    expect(game.history().some((item) => item.levelId === 3)).toBe(false);
    expect(game.modules().filter((m) => m.isUnlocked).map((m) => m.id)).toEqual([1, 2, 3]);
    expect(api.pendingSync()).toBe(0);

    // Volver a completar Nivel 3 y luego reiniciar Nivel 1: borra 1, 2 y 3 de la Bitácora y bloquea 2..6
    await firstValueFrom(api.startLevelByNumber(3));
    for (const ex of l3Exercises) {
      await firstValueFrom(api.submitAttempt(correctSubmission(3, ex)));
    }
    await firstValueFrom(api.finalizeLevelByNumber(3));
    http.match(() => true).forEach((req) => req.error(new ProgressEvent('error'), { status: 0 }));
    expect(game.completedLevels().map((lvl) => lvl.levelId)).toEqual([1, 2, 3]);

    api.resetLevel().subscribe();
    http.expectOne(`${base}/progress/levels/l1/reset/`).flush({
      reinicio: { fecha_reinicio: new Date(Date.now() + 5000).toISOString() },
      progreso: {
        progreso_id: 'p1',
        nivel: 'l1',
        nivel_titulo: 'Aeropuerto',
        estado: 'DISPONIBLE',
        fecha_inicio: null,
        fecha_finalizacion: null,
        fecha_reinicio: new Date(Date.now() + 5000).toISOString(),
        ejercicios_completados: 0,
        ejercicios_totales: 1,
        recompensa_otorgada: true,
      },
    });

    expect(game.completedLevels()).toEqual([]);
    expect(game.history()).toEqual([]);
    expect(game.modules().filter((m) => m.isUnlocked).map((m) => m.id)).toEqual([1]);
    expect(api.isLevelCurrentlyCompleted(3)).toBe(false);
    expect(api.pendingSync()).toBe(0);
  });

  it('keeps only 1 default customization item per category and preserves purchased items when switching equipment', () => {
    const api = TestBed.inject(GameApiService);
    const player = TestBed.inject(PlayerService);
    const base = environment.apiBaseUrl;

    // Solo 1 objeto predeterminado por categoría (cabeza, camisa, pantalón, piel)
    expect(player.isCustomizationUnlocked('head_chullo')).toBe(true);
    expect(player.isCustomizationUnlocked('shirt_white')).toBe(true);
    expect(player.isCustomizationUnlocked('pants_blue')).toBe(true);
    expect(player.isCustomizationUnlocked('skin_default')).toBe(true);
    expect(player.isCustomizationUnlocked('head_none')).toBe(false);
    expect(player.isCustomizationUnlocked('head_gorra')).toBe(false);
    expect(player.isCustomizationUnlocked('skin_light')).toBe(false);
    expect(player.isCustomizationUnlocked('shirt_red')).toBe(false);

    api.avatar.set({
      avatar_id: 'av-test',
      soles: 100,
      actualizado_en: '2026-01-01T10:00:00Z',
      elementos: [
        {
          avatar_elemento_id: 'ae-white',
          elemento_id: 'el-white',
          fecha_seleccion: '2026-01-01T10:00:00Z',
          nombre: 'Polo Blanco',
          categoria: 'shirt',
          equipado: true,
          recurso_visual: 'shirt_white',
        },
      ],
    });
    player.setServerSoles(100);

    // Compra Polo Guía por 30 Soles y lo equipa
    api.purchaseElement('el-red').subscribe();
    http.expectOne(`${base}/avatars/shop/elements/el-red/purchase/`).flush({
      elemento: {
        avatar_elemento_id: 'ae-red',
        elemento_id: 'el-red',
        fecha_seleccion: '2026-01-01T10:01:00Z',
        nombre: 'Polo Guía',
        categoria: 'shirt',
        equipado: false,
        recurso_visual: 'shirt_red',
      },
      comprado: true,
      soles: 70,
    });
    expect(player.soles()).toBe(70);

    api.equipElement('ae-red', true).subscribe();
    http.expectOne(`${base}/avatars/elements/ae-red/`).flush({
      avatar_elemento_id: 'ae-red',
      elemento_id: 'el-red',
      fecha_seleccion: '2026-01-01T10:01:00Z',
      nombre: 'Polo Guía',
      categoria: 'shirt',
      equipado: true,
      recurso_visual: 'shirt_red',
    });
    expect(player.player().equippedAttributes.shirtId).toBe('shirt_red');
    expect(api.ownedAvatarElement('el-red')).toBeTruthy();
    expect(api.ownedAvatarElement('el-white')).toBeTruthy();

    // Al cambiar de vuelta al Polo Blanco, el Polo Guía debe seguir comprado y el saldo en 70 Soles
    api.equipElement('ae-white', true).subscribe();
    http.expectOne(`${base}/avatars/elements/ae-white/`).flush({
      avatar_elemento_id: 'ae-white',
      elemento_id: 'el-white',
      fecha_seleccion: '2026-01-01T10:00:00Z',
      nombre: 'Polo Blanco',
      categoria: 'shirt',
      equipado: true,
      recurso_visual: 'shirt_white',
    });
    expect(player.soles()).toBe(70);
    expect(player.player().equippedAttributes.shirtId).toBe('shirt_white');
    expect(api.ownedAvatarElement('el-red')).toBeTruthy();
    expect(api.ownedAvatarElement('el-red')?.equipado).toBe(false);
    expect(api.ownedAvatarElement('el-white')?.equipado).toBe(true);
    expect(player.isCustomizationUnlocked('shirt_red')).toBe(true);
  });
});
