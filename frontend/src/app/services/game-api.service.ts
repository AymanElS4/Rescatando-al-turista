import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import {
  Observable,
  TimeoutError,
  catchError,
  defer,
  finalize,
  from,
  forkJoin,
  map,
  of,
  shareReplay,
  switchMap,
  tap,
  timeout,
  throwError,
} from 'rxjs';
import { environment } from '../../environments/environment';
import { ActivityHistoryItem, ActivityType, CompletedLevelRecord } from '../models/game.models';
import { GameService } from './game.service';
import { PlayerService } from './player.service';
import { QuestService } from './quest.service';
import { BurnedLevelsStore } from './burned-levels.store';
import { evaluateBurnedSubmission } from './burned-levels.engine';
import { BurnedSyncRunner, PendingSyncItem, SyncReport, newAttemptId } from './burned-levels.sync';
import { BURNED_LEVELS_SYNC_ENABLED } from '../data/burned-levels.config';

export type ExerciseType =
  | 'SELECCION'
  | 'TEXTO_ALTERNATIVO'
  | 'ORAL'
  | 'SOPA_DE_LETRAS'
  | 'UNIR_CON_LINEAS'
  | 'BUSCAR_OBJETOS';

export interface ApiCollection<T> {
  results: T[];
  next?: string | null;
  previous?: string | null;
  count?: number;
}

export interface BackendLevel {
  nivel_id: string;
  numero: number;
  titulo: string;
  descripcion: string;
}

export interface BackendExercise {
  ejercicio_id: string;
  tipo: ExerciseType;
  orden: number;
  enunciado: string;
  frases_objetivo: string[];
  recompensa_soles: number;
  instruccion: string;
  obligatorio: boolean;
  contenido: unknown[] | Record<string, unknown>;
  idioma: string;
  introduccion_titulo: string;
  introduccion_contenido: string;
  objetivo_aprendizaje: string;
  introduccion_recurso_visual: string;
  opciones: Array<{ opcion_id: string; texto: string; explicacion_es: string }>;
  audios: Array<{
    audio_id: string;
    ruta_recurso: string;
    formato: string;
    duracion_segundos: string;
    idioma: string;
  }>;
  sopa_letras?: {
    filas: number;
    columnas: number;
    matriz: string[][];
    palabras: Array<{
      palabra_id: string;
      palabra: string;
      traduccion: string;
      pista: string;
      recurso_visual: string;
      orden: number;
    }>;
  } | null;
  unir_lineas?: {
    mezclar_elementos: boolean;
    enunciados: Array<{
      enunciado_union_id: string;
      texto: string;
      audio: unknown;
      orden: number;
    }>;
    elementos: Array<{
      elemento_id: string;
      categoria: 'PERSONAJE' | 'OCUPACION' | 'LUGAR' | 'PAIS';
      contenido: string;
      traduccion: string;
      recurso_visual: string;
      orden: number;
    }>;
  } | null;
  busqueda_objetos?: {
    escena_recurso: string;
    objetos: Array<{
      objeto_id: string;
      nombre: string;
      pista: string;
      recurso_visual: string;
      orden: number;
    }>;
  } | null;
}

/** Rectángulo normalizado (0..1) respecto a la escena. */
export interface NormalizedRect {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

/** Estructura de `contenido` de los ejercicios BUSCAR_OBJETOS de los niveles 3-6. */
export interface SearchExerciseContent {
  actividad?: string;
  escena?: { titulo?: string; fondo_recurso?: string };
  objetivo?: NormalizedRect;
  senuelos?: Array<NormalizedRect & { nombre: string; mensaje_error?: string; recurso_visual?: string }>;
  mensajes_error?: string[];
}

export interface BackendLevelDetail extends BackendLevel {
  ejercicios: BackendExercise[];
}

export interface BackendProgress {
  progreso_id: string;
  nivel: string;
  nivel_titulo: string;
  estado: 'BLOQUEADO' | 'DISPONIBLE' | 'EN_PROGRESO' | 'COMPLETADO';
  fecha_inicio: string | null;
  fecha_finalizacion: string | null;
  fecha_reinicio?: string | null;
  ejercicios_completados: number;
  ejercicios_totales: number;
  recompensa_otorgada?: boolean;
}

export interface BackendAttempt {
  intento_id: string;
  ejercicio: string;
  tipo_intento: ExerciseType;
  fecha_hora: string;
  completado: boolean;
  es_correcto: boolean;
  puntuacion: string | number;
  estado_sincronizacion: string;
  retroalimentaciones: Array<{
    retroalimentacion_id: string;
    tipo: string;
    mensaje_es: string;
    explicacion: string;
  }>;
  created?: boolean;
  soles_ganados?: number;
}

export interface BackendLevelRecord {
  registro_id: string;
  nivel: string;
  nivel_titulo: string;
  fecha_finalizacion: string;
  puntaje_total: string | number;
  cantidad_aciertos: number;
  cantidad_errores: number;
  soles_ganados?: number;
}

export interface BackendAvatarElement {
  avatar_elemento_id: string;
  elemento_id: string;
  fecha_seleccion: string;
  nombre: string;
  categoria: string;
  equipado: boolean;
  recurso_visual: string;
}

export interface BackendAvatar {
  avatar_id: string;
  soles: number;
  actualizado_en: string;
  elementos: BackendAvatarElement[];
}

export interface BackendShopElement {
  elemento_id: string;
  nombre: string;
  categoria: string;
  recurso_visual: string;
  precio_soles: number;
}

export interface BackendShop {
  tienda_id: string;
  nombre: string;
  descripcion: string;
  elementos: BackendShopElement[];
}

export interface SpeechRecognition {
  transcripcion: string;
  confianza_reconocimiento?: number | null;
}

export interface SpeechEvaluation {
  intento_id: string;
  resultado_id: string;
  frase_objetivo: string;
  frases_objetivo: string[];
  transcripcion: string;
  puntuacion_coincidencia: string | number;
  confianza_media?: number | null;
  nota?: string;
  creado: boolean;
  completado: boolean;
  es_correcto: boolean;
  soles_ganados: number;
  retroalimentaciones: BackendAttempt['retroalimentaciones'];
}

export interface AttemptSubmission {
  ejercicio: string;
  palabras_encontradas?: Array<{
    palabra_id: string;
    fila_inicio: number;
    columna_inicio: number;
    fila_fin: number;
    columna_fin: number;
  }>;
  matriz?: string[][];
  respuestas_union?: Array<{
    enunciado_union_id: string;
    personaje: string;
    ocupacion?: string | null;
    lugar?: string | null;
    pais?: string | null;
  }>;
  objetos_encontrados?: Array<{
    objeto_id: string;
    x: number;
    y: number;
  }>;
  opcion_seleccionada?: string;
  respuesta_texto?: string;
}

export interface FinalizeLevelResult extends BackendLevelRecord {
  soles_ganados: number;
}

@Injectable({ providedIn: 'root' })
export class GameApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiBaseUrl;
  private readonly gameService = inject(GameService);
  private readonly playerService = inject(PlayerService);
  private readonly questService = inject(QuestService);

  readonly level = signal<BackendLevelDetail | null>(null);
  readonly levelTwo = signal<BackendLevelDetail | null>(null);
  readonly progress = signal<BackendProgress | null>(null);
  readonly progresses = signal<BackendProgress[]>([]);
  readonly levels = signal<BackendLevel[]>([]);
  readonly attempts = signal<BackendAttempt[]>([]);
  readonly levelRecords = signal<BackendLevelRecord[]>([]);
  readonly avatar = signal<BackendAvatar | null>(null);
  readonly shop = signal<BackendShop[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);

  /** Contenido de los niveles 3-6 cargado dinámicamente desde el backend (clave = número de nivel). */
  /** Niveles 3-6 con ejercicios incrustados en el frontend (ver data/burned-levels.*). */
  private readonly burned = new BurnedLevelsStore();
  readonly levelDetails = signal<Record<number, BackendLevelDetail>>(this.burned.details());

  /** Intentos/finalizaciones locales de los niveles 3-6 que aún no llegan al backend. */
  readonly pendingSync = signal(this.burned.state.pending.length);
  /** Estado de la conexión del navegador (los niveles 3-6 funcionan igual sin red). */
  readonly isOnline = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  readonly syncMessage = signal<string | null>(null);
  private readonly syncRunner = new BurnedSyncRunner(
    this.http,
    this.apiUrl,
    this.burned,
    () => this.refreshAfterSync(),
  );

  constructor() {
    this.registerLevelNumbers(this.burned.levelSummaries());
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnline.set(true);
        this.syncBurned();
      });
      window.addEventListener('offline', () => this.isOnline.set(false));
    }
  }

  /**
   * Envía al backend la cola de intentos locales de los niveles 3-6 (si hay conexión).
   * No lanza errores: ante cualquier fallo los datos siguen en la cola y se reintentan después.
   */
  syncBurned(): Promise<SyncReport | null> {
    if (!this.burned.enabled || !BURNED_LEVELS_SYNC_ENABLED || !this.burned.state.pending.length) {
      return Promise.resolve(null);
    }
    return this.syncRunner.flush().then(
      (report) => {
        this.pendingSync.set(this.burned.state.pending.length);
        this.syncMessage.set(report.message);
        return report;
      },
      () => null,
    );
  }

  private refreshAfterSync(): void {
    this.pendingSync.set(this.burned.state.pending.length);
    this.loadAvatarAndShop().subscribe({ error: () => undefined });
  }

  private enqueueSync(item: PendingSyncItem): void {
    if (!BURNED_LEVELS_SYNC_ENABLED) {
      return;
    }
    this.burned.state.pending = [...this.burned.state.pending, item];
    this.pendingSync.set(this.burned.state.pending.length);
  }

  private levelTwoDataRequest?: Observable<BackendLevelDetail>;
  private readonly levelDataRequests = new Map<number, Observable<BackendLevelDetail>>();
  private readonly knownLevelNumbers = new Map<string, number>();

  loadGameData(): Observable<void> {
    this.loading.set(true);
    this.loadError.set(null);

    return this.http.get<ApiCollection<BackendLevel> | BackendLevel[]>(`${this.apiUrl}/content/levels/`).pipe(
      map((response) => this.asArray(response)),
      switchMap((levels) => {
        this.registerLevelNumbers(levels);
        const levelOne = levels.find((level) => level.numero === 1);
        if (!levelOne) {
          return throwError(() => new Error('El backend no tiene contenido para el nivel 1.'));
        }

        return forkJoin({
          level: this.http.get<BackendLevelDetail>(`${this.apiUrl}/content/levels/${levelOne.nivel_id}/`),
          progress: this.http.get<ApiCollection<BackendProgress> | BackendProgress[]>(`${this.apiUrl}/progress/levels/`),
          attempts: this.http.get<ApiCollection<BackendAttempt> | BackendAttempt[]>(`${this.apiUrl}/progress/attempts/`),
          records: this.http.get<ApiCollection<BackendLevelRecord> | BackendLevelRecord[]>(`${this.apiUrl}/progress/records/`),
          avatar: this.http.get<BackendAvatar>(`${this.apiUrl}/avatars/me/`),
          shop: this.http.get<ApiCollection<BackendShop> | BackendShop[]>(`${this.apiUrl}/avatars/shop/`),
        }).pipe(
          map((data) => ({
            ...data,
            progressList: this.asArray(data.progress),
            attempts: this.asArray(data.attempts),
            records: this.asArray(data.records),
            shop: this.asArray(data.shop),
          })),
          tap((data) => {
            this.level.set(data.level);
            this.registerLevelNumbers([data.level, ...this.burned.levelSummaries()]);
            const progress = data.progressList.find((item) => item.nivel === levelOne.nivel_id) ?? null;
            this.levels.set(this.withBurnedLevels(levels));
            this.progress.set(progress);
            this.progresses.set(this.withBurnedProgresses(data.progressList));
            const localAttemptIds = new Set(this.burned.state.attempts.map((attempt) => attempt.intento_id));
            this.attempts.set([
              ...data.attempts.filter((attempt) => !localAttemptIds.has(attempt.intento_id)),
              ...this.burned.state.attempts,
            ]);
            const localRecordIds = new Set(this.burned.state.records.map((record) => record.registro_id));
            this.levelRecords.set([
              ...data.records.filter((record) => !localRecordIds.has(record.registro_id)),
              ...this.burned.state.records,
            ]);
            this.avatar.set(data.avatar);
            this.shop.set(data.shop);
            this.syncAvatarToPlayer(data.avatar);
            this.syncFrontendState(true);
            this.prefetchUnlockedDetails(levels);
            void this.syncBurned();
          }),
          map(() => undefined),
        );
      }),
      tap({
        next: () => this.loading.set(false),
        error: () => this.loading.set(false),
      }),
      catchError((error: unknown) => {
        this.loading.set(false);
        this.loadError.set(this.getErrorMessage(error));
        return throwError(() => error);
      }),
    );
  }

  loadAvatarAndShop(): Observable<void> {
    return forkJoin({
      avatar: this.http.get<BackendAvatar>(`${this.apiUrl}/avatars/me/`),
      shop: this.http.get<ApiCollection<BackendShop> | BackendShop[]>(`${this.apiUrl}/avatars/shop/`),
    }).pipe(
      tap(({ avatar, shop }) => {
        this.avatar.set(avatar);
        this.shop.set(this.asArray(shop));
        this.syncAvatarToPlayer(avatar);
      }),
      map(() => undefined),
    );
  }

  exerciseByType(type: ExerciseType, order?: number): BackendExercise | null {
    const exercises = this.level()?.ejercicios ?? [];
    return exercises.find((exercise) => exercise.tipo === type && (order === undefined || exercise.orden === order)) ?? null;
  }

  loadLevelTwoData(): Observable<BackendLevelDetail> {
    const cachedLevel = this.levelTwo();
    if (cachedLevel) {
      return of(cachedLevel);
    }
    if (this.levelTwoDataRequest) {
      return this.levelTwoDataRequest;
    }

    const knownLevels = this.levels();
    const levelsRequest = knownLevels.length
      ? of(knownLevels)
      : this.http.get<ApiCollection<BackendLevel> | BackendLevel[]>(`${this.apiUrl}/content/levels/`).pipe(
        map((response) => this.asArray(response)),
      );
    this.levelTwoDataRequest = levelsRequest.pipe(
      switchMap((levels) => {
        const levelTwo = levels.find((item) => item.numero === 2);
        if (!levelTwo) {
          return throwError(() => new Error('El backend no tiene contenido para el nivel 2.'));
        }
        return this.http.get<BackendLevelDetail>(`${this.apiUrl}/content/levels/${levelTwo.nivel_id}/`).pipe(
          tap((detail) => {
            this.registerLevelNumbers([detail]);
            this.levelTwo.set(detail);
            this.syncFrontendState();
          }),
        );
      }),
      finalize(() => {
        this.levelTwoDataRequest = undefined;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.levelTwoDataRequest;
  }

  levelTwoExerciseByType(type: ExerciseType, order?: number): BackendExercise | null {
    const exercises = this.levelTwo()?.ejercicios ?? [];
    return exercises.find((exercise) => exercise.tipo === type && (order === undefined || exercise.orden === order)) ?? null;
  }

  levelTwoPassportExercise(): BackendExercise | null {
    return (
      this.levelTwoExerciseByType('BUSCAR_OBJETOS', 1) ??
      this.levelTwoExerciseByType('SELECCION', 1)
    );
  }

  getIncompletePrerequisite(type: ExerciseType): BackendExercise | null {
    const target = this.exerciseByType(type);
    const level = this.level();
    if (!target || !level) {
      return null;
    }

    const resetAtValue = this.progress()?.fecha_reinicio;
    const resetAt = resetAtValue ? Date.parse(resetAtValue) : 0;
    const completedExerciseIds = new Set(
      this.attempts()
        .filter((attempt) =>
          attempt.completado &&
          (!resetAt || Date.parse(attempt.fecha_hora) > resetAt),
        )
        .map((attempt) => attempt.ejercicio),
    );
    return level.ejercicios
      .filter((exercise) => exercise.obligatorio && exercise.orden < target.orden)
      .sort((left, right) => left.orden - right.orden)
      .find((exercise) => !completedExerciseIds.has(exercise.ejercicio_id)) ?? null;
  }

  getIncompleteLevelTwoPrerequisite(type: ExerciseType): BackendExercise | null {
    const target = type === 'BUSCAR_OBJETOS'
      ? this.levelTwoPassportExercise()
      : this.levelTwoExerciseByType(type);
    const level = this.levelTwo();
    if (!target || !level) {
      return null;
    }

    const progress = this.progresses().find((item) => item.nivel === level.nivel_id);
    const resetAtValue = progress?.fecha_reinicio;
    const resetAt = resetAtValue ? Date.parse(resetAtValue) : 0;
    const completedExerciseIds = new Set(
      this.attempts()
        .filter((attempt) =>
          attempt.completado &&
          (!resetAt || Date.parse(attempt.fecha_hora) > resetAt),
        )
        .map((attempt) => attempt.ejercicio),
    );
    return level.ejercicios
      .filter((exercise) => exercise.obligatorio && exercise.orden < target.orden)
      .sort((left, right) => left.orden - right.orden)
      .find((exercise) => !completedExerciseIds.has(exercise.ejercicio_id)) ?? null;
  }

  // ---------------------------------------------------------------------------
  // Niveles 3-6: acceso genérico al contenido importado desde los documentos
  // JSON del backend (apps/content/content_data/level_N.json).
  // ---------------------------------------------------------------------------

  levelData(levelNumber: number): BackendLevelDetail | null {
    if (levelNumber === 2) {
      return this.levelTwo();
    }
    return this.levelDetails()[levelNumber] ?? null;
  }

  loadLevelData(levelNumber: number): Observable<BackendLevelDetail> {
    const burnedDetail = this.burned.detail(levelNumber);
    if (burnedDetail) {
      this.levelDetails.update((items) => ({ ...items, [levelNumber]: burnedDetail }));
      this.levels.set(this.withBurnedLevels(this.levels()));
      this.progresses.set(this.withBurnedProgresses(this.progresses()));
      return of(burnedDetail);
    }
    const cached = this.levelData(levelNumber);
    if (cached) {
      return of(cached);
    }
    const pending = this.levelDataRequests.get(levelNumber);
    if (pending) {
      return pending;
    }

    const knownLevels = this.levels();
    const levelsRequest = knownLevels.length
      ? of(knownLevels)
      : this.http.get<ApiCollection<BackendLevel> | BackendLevel[]>(`${this.apiUrl}/content/levels/`).pipe(
        map((response) => this.asArray(response)),
        tap((levels) => this.levels.set(levels)),
      );
    const request = levelsRequest.pipe(
      switchMap((levels) => {
        const target = levels.find((item) => item.numero === levelNumber);
        if (!target) {
          return throwError(() => new Error(`El backend no tiene contenido para el nivel ${levelNumber}. Importa el documento de ejercicios (import_level_content --level ${levelNumber}).`));
        }
        return this.http.get<BackendLevelDetail>(`${this.apiUrl}/content/levels/${target.nivel_id}/`).pipe(
          tap((detail) => {
            this.registerLevelNumbers([detail]);
            if (levelNumber === 2) {
              this.levelTwo.set(detail);
            } else {
              this.levelDetails.update((items) => ({ ...items, [levelNumber]: detail }));
            }
            this.syncFrontendState();
          }),
        );
      }),
      finalize(() => this.levelDataRequests.delete(levelNumber)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.levelDataRequests.set(levelNumber, request);
    return request;
  }

  levelExerciseByType(levelNumber: number, type: ExerciseType, order?: number): BackendExercise | null {
    const exercises = this.levelData(levelNumber)?.ejercicios ?? [];
    return exercises.find((exercise) => exercise.tipo === type && (order === undefined || exercise.orden === order)) ?? null;
  }

  /** Ejercicios obligatorios de un tipo, ordenados por `orden`. */
  levelExercisesByType(levelNumber: number, type: ExerciseType): BackendExercise[] {
    return (this.levelData(levelNumber)?.ejercicios ?? [])
      .filter((exercise) => exercise.tipo === type && exercise.obligatorio)
      .sort((left, right) => left.orden - right.orden);
  }

  levelCompletedExerciseIds(levelNumber: number): Set<string> {
    const level = this.levelData(levelNumber);
    if (!level) {
      return new Set();
    }
    const progress = this.progresses().find((item) => item.nivel === level.nivel_id);
    const resetAt = progress?.fecha_reinicio ? Date.parse(progress.fecha_reinicio) : 0;
    return new Set(
      this.attempts()
        .filter((attempt) =>
          attempt.completado &&
          (!resetAt || Date.parse(attempt.fecha_hora) > resetAt),
        )
        .map((attempt) => attempt.ejercicio),
    );
  }

  isLevelExerciseCompleted(levelNumber: number, exercise: BackendExercise | null): boolean {
    return !!exercise && this.levelCompletedExerciseIds(levelNumber).has(exercise.ejercicio_id);
  }

  /** Primer ejercicio obligatorio anterior (por `orden`) al ejercicio indicado que aún no se completó. */
  getIncompleteLevelPrerequisiteFor(levelNumber: number, target: BackendExercise | null): BackendExercise | null {
    const level = this.levelData(levelNumber);
    if (!target || !level) {
      return null;
    }
    const completedExerciseIds = this.levelCompletedExerciseIds(levelNumber);
    return level.ejercicios
      .filter((exercise) => exercise.obligatorio && exercise.orden < target.orden)
      .sort((left, right) => left.orden - right.orden)
      .find((exercise) => !completedExerciseIds.has(exercise.ejercicio_id)) ?? null;
  }

  getIncompleteLevelPrerequisiteByType(levelNumber: number, type: ExerciseType): BackendExercise | null {
    return this.getIncompleteLevelPrerequisiteFor(levelNumber, this.levelExerciseByType(levelNumber, type));
  }

  /** `true` cuando todos los ejercicios obligatorios del nivel ya tienen un intento completado. */
  areAllLevelExercisesCompleted(levelNumber: number): boolean {
    const level = this.levelData(levelNumber);
    if (!level) {
      return false;
    }
    const completed = this.levelCompletedExerciseIds(levelNumber);
    const required = level.ejercicios.filter((exercise) => exercise.obligatorio);
    return required.length > 0 && required.every((exercise) => completed.has(exercise.ejercicio_id));
  }

  startLevelByNumber(levelNumber: number): Observable<BackendProgress> {
    if (this.burned.has(levelNumber)) {
      return defer(() => of(this.burnedStart(levelNumber)));
    }
    const levelId = this.levelData(levelNumber)?.nivel_id;
    if (!levelId) {
      return throwError(() => new Error(`El nivel ${levelNumber} no está cargado desde el backend.`));
    }
    const existingProgress = this.progresses().find((progress) => progress.nivel === levelId);
    if (existingProgress?.estado === 'EN_PROGRESO' || existingProgress?.estado === 'COMPLETADO') {
      return of(existingProgress);
    }
    return this.http.post<BackendProgress>(`${this.apiUrl}/progress/levels/${levelId}/start/`, {}).pipe(
      tap((progress) => {
        this.progresses.update((items) => [
          progress,
          ...items.filter((item) => item.nivel !== progress.nivel),
        ]);
        this.syncFrontendState();
      }),
    );
  }

  resetLevelByNumber(levelNumber: number): Observable<BackendProgress> {
    if (this.burned.has(levelNumber)) {
      return defer(() => of(this.burnedReset(levelNumber)));
    }
    const levelId = this.levelData(levelNumber)?.nivel_id;
    if (!levelId) {
      return throwError(() => new Error(`El nivel ${levelNumber} no está cargado desde el backend.`));
    }
    return this.http.post<{
      reinicio: { fecha_reinicio: string };
      progreso: BackendProgress;
    }>(`${this.apiUrl}/progress/levels/${levelId}/reset/`, {}).pipe(
      map((response) => ({ ...response.progreso, fecha_reinicio: response.reinicio.fecha_reinicio })),
      tap((progress) => {
        this.applyLevelReset(
          levelNumber,
          progress,
          progress.fecha_reinicio ?? new Date().toISOString(),
        );
      }),
    );
  }

  finalizeLevelByNumber(levelNumber: number): Observable<FinalizeLevelResult> {
    if (this.burned.has(levelNumber)) {
      return defer(() => {
        try {
          return of(this.burnedFinalize(levelNumber));
        } catch (error) {
          return throwError(() => error);
        }
      });
    }
    const levelId = this.levelData(levelNumber)?.nivel_id;
    if (!levelId) {
      return throwError(() => new Error(`El nivel ${levelNumber} no está cargado desde el backend.`));
    }
    return this.http.post<FinalizeLevelResult>(`${this.apiUrl}/progress/levels/${levelId}/finalize/`, {}).pipe(
      tap((record) => {
        this.levelRecords.update((records) => [
          record,
          ...records.filter((item) => item.registro_id !== record.registro_id),
        ]);
        this.progresses.update((items) =>
          items.map((item) =>
            item.nivel === levelId
              ? {
                ...item,
                estado: 'COMPLETADO',
                fecha_finalizacion: record.fecha_finalizacion,
                recompensa_otorgada: true,
              }
              : item,
          ),
        );
        this.syncFrontendState();
      }),
      switchMap((record) => this.http.get<BackendAvatar>(`${this.apiUrl}/avatars/me/`).pipe(
        tap((avatar) => {
          this.avatar.set(avatar);
          this.syncAvatarToPlayer(avatar);
        }),
        map(() => record),
      )),
    );
  }

  startLevel(): Observable<BackendProgress> {
    const levelId = this.requireLevelId();
    return this.http.post<BackendProgress>(`${this.apiUrl}/progress/levels/${levelId}/start/`, {}).pipe(
      tap((progress) => {
        this.progress.set(progress);
        this.progresses.update((items) => [
          progress,
          ...items.filter((item) => item.nivel !== progress.nivel),
        ]);
        this.syncFrontendState(true);
      }),
    );
  }

  startLevelTwo(): Observable<BackendProgress> {
    const levelId = this.levelTwo()?.nivel_id;
    if (!levelId) {
      return throwError(() => new Error('El nivel 2 no está cargado desde el backend.'));
    }

    const existingProgress = this.progresses().find((progress) => progress.nivel === levelId);
    if (existingProgress?.estado === 'EN_PROGRESO' || existingProgress?.estado === 'COMPLETADO') {
      return of(existingProgress);
    }

    return this.http.post<BackendProgress>(`${this.apiUrl}/progress/levels/${levelId}/start/`, {}).pipe(
      tap((progress) => {
        this.progresses.update((items) => [
          progress,
          ...items.filter((item) => item.nivel !== progress.nivel),
        ]);
        this.syncFrontendState();
      }),
    );
  }

  resetLevelTwo(): Observable<BackendProgress> {
    const levelId = this.levelTwo()?.nivel_id;
    if (!levelId) {
      return throwError(() => new Error('El nivel 2 no está cargado desde el backend.'));
    }

    return this.http.post<{
      reinicio: { fecha_reinicio: string };
      progreso: BackendProgress;
    }>(`${this.apiUrl}/progress/levels/${levelId}/reset/`, {}).pipe(
      map((response) => ({ ...response.progreso, fecha_reinicio: response.reinicio.fecha_reinicio })),
      tap((progress) => {
        this.applyLevelReset(
          2,
          progress,
          progress.fecha_reinicio ?? new Date().toISOString(),
        );
      }),
    );
  }

  resetLevel(): Observable<BackendProgress> {
    const levelId = this.requireLevelId();
    return this.http.post<{
      reinicio: { fecha_reinicio: string };
      progreso: BackendProgress;
    }>(`${this.apiUrl}/progress/levels/${levelId}/reset/`, {}).pipe(
      map((response) => ({ ...response.progreso, fecha_reinicio: response.reinicio.fecha_reinicio })),
      tap((progress) => {
        this.applyLevelReset(
          1,
          progress,
          progress.fecha_reinicio ?? new Date().toISOString(),
        );
      }),
    );
  }

  submitAttempt(submission: AttemptSubmission): Observable<BackendAttempt> {
    if (this.burned.findExercise(submission.ejercicio)) {
      return defer(() => {
        try {
          return of(this.burnedSubmit(submission));
        } catch (error) {
          return throwError(() => error);
        }
      });
    }
    return this.http.post<BackendAttempt>(`${this.apiUrl}/progress/attempts/submit/`, submission).pipe(
      tap((attempt) => {
        this.attempts.update((attempts) => [attempt, ...attempts]);
        if (attempt.soles_ganados) {
          this.avatar.update((avatar) =>
            avatar ? { ...avatar, soles: avatar.soles + (attempt.soles_ganados ?? 0) } : avatar,
          );
        }
        this.syncFrontendState();
      }),
    );
  }

  evaluateSpeech(exerciseId: string, audio: Blob): Observable<SpeechEvaluation> {
    const formData = new FormData();
    formData.append('ejercicio', exerciseId);
    formData.append('audio', audio, 'speaking.wav');
    return this.http.post<SpeechEvaluation>(`${this.apiUrl}/speech/evaluate/`, formData).pipe(
      timeout({ first: 30_000 }),
      tap((result) => {
        this.attempts.update((attempts) => [{
          intento_id: result.intento_id,
          ejercicio: exerciseId,
          tipo_intento: 'ORAL',
          fecha_hora: new Date().toISOString(),
          completado: result.completado,
          es_correcto: result.es_correcto,
          puntuacion: result.puntuacion_coincidencia,
          estado_sincronizacion: 'SINCRONIZADO',
          retroalimentaciones: result.retroalimentaciones,
          soles_ganados: result.soles_ganados,
          created: result.creado,
        }, ...attempts]);
        if (result.soles_ganados) {
          this.avatar.update((avatar) =>
            avatar ? { ...avatar, soles: avatar.soles + result.soles_ganados } : avatar,
          );
        }
        this.syncFrontendState();
      }),
      catchError((error: unknown) => {
        if (error instanceof TimeoutError) {
          return throwError(() => new Error(
            'La evaluación de voz tardó más de 30 segundos. Comprueba los registros del backend e inténtalo de nuevo.',
          ));
        }
        return throwError(() => error);
      }),
    );
  }

  /**
   * Solo transcribe un audio WAV (`/speech/recognize/`); no registra ningún intento. Lo usa el speaking
   * oral de los niveles 3-6: la frase se compara en el navegador y el intento se guarda después como
   * el ejercicio de selección correspondiente (ver `HubSpeakingBase`).
   */
  recognizeSpeech(audio: Blob): Observable<SpeechRecognition> {
    const formData = new FormData();
    formData.append('audio', audio, 'speaking.wav');
    return this.http.post<SpeechRecognition>(`${this.apiUrl}/speech/recognize/`, formData).pipe(
      timeout({ first: 30_000 }),
      catchError((error: unknown) => {
        if (error instanceof TimeoutError) {
          return throwError(() => new Error('El reconocimiento de voz tardó más de 30 segundos.'));
        }
        return throwError(() => error);
      }),
    );
  }

  /** Opción correcta de un ejercicio de selección incrustado (frase que el guía debe decir). */
  burnedCorrectOption(exerciseId: string): BackendExercise['opciones'][number] | null {
    const found = this.burned.findExercise(exerciseId);
    if (!found || found.exercise.tipo !== 'SELECCION') {
      return null;
    }
    const options = found.keys?.opciones ?? {};
    return found.exercise.opciones.find((option) => options[option.opcion_id]?.es_correcta) ?? null;
  }

  finalizeLevelTwo(): Observable<FinalizeLevelResult> {
    const levelId = this.levelTwo()?.nivel_id;
    if (!levelId) {
      return throwError(() => new Error('El nivel 2 no está cargado desde el backend.'));
    }
    return this.http.post<FinalizeLevelResult>(`${this.apiUrl}/progress/levels/${levelId}/finalize/`, {}).pipe(
      tap((record) => {
        this.levelRecords.update((records) => [
          record,
          ...records.filter((item) => item.registro_id !== record.registro_id),
        ]);
        this.progresses.update((items) =>
          items.map((item) =>
            item.nivel === levelId
              ? {
                ...item,
                estado: 'COMPLETADO',
                fecha_finalizacion: record.fecha_finalizacion,
                recompensa_otorgada: true,
              }
              : item,
          ),
        );
        this.syncFrontendState();
      }),
      switchMap((record) => this.http.get<BackendAvatar>(`${this.apiUrl}/avatars/me/`).pipe(
        tap((avatar) => {
          this.avatar.set(avatar);
          this.syncAvatarToPlayer(avatar);
        }),
        map(() => record),
      )),
    );
  }

  finalizeLevel(): Observable<FinalizeLevelResult> {
    const levelId = this.requireLevelId();
    return this.http.post<FinalizeLevelResult>(`${this.apiUrl}/progress/levels/${levelId}/finalize/`, {}).pipe(
      tap((record) => {
        this.levelRecords.update((records) => [
          record,
          ...records.filter((item) => item.registro_id !== record.registro_id),
        ]);
        const progress = this.progress();
        if (progress) {
          const completedProgress: BackendProgress = {
            ...progress,
            estado: 'COMPLETADO',
            fecha_finalizacion: record.fecha_finalizacion,
            recompensa_otorgada: true,
          };
          this.progress.set(completedProgress);
          this.progresses.update((items) => [
            completedProgress,
            ...items.filter((item) => item.nivel !== levelId),
          ]);
        }
        this.syncFrontendState();
      }),
      switchMap((record) => this.http.get<BackendAvatar>(`${this.apiUrl}/avatars/me/`).pipe(
        tap((avatar) => {
          this.avatar.set(avatar);
          this.syncAvatarToPlayer(avatar);
        }),
        map(() => record),
      )),
    );
  }

  /** Devuelve el detalle cargado de un nivel (1-6) si está disponible en memoria. */
  levelDetailFor(levelNumber: number): BackendLevelDetail | null {
    if (levelNumber === 1) {
      return this.level();
    }
    if (levelNumber === 2) {
      return this.levelTwo();
    }
    return this.levelData(levelNumber);
  }

  /** Indica si existe al menos un registro de finalización activo para el nivel indicado. */
  hasCompletedLevelRecord(levelNumber: number): boolean {
    return this.levelRecords().some((record) => this.recordLevelNumber(record) === levelNumber);
  }

  /** Indica si el nivel indicado figura como completado actualmente (sin reinicio posterior). */
  isLevelCurrentlyCompleted(levelNumber: number): boolean {
    return this.progressForLevel(levelNumber)?.estado === 'COMPLETADO';
  }

  /** Indica si la recompensa única de 100 Soles por finalizar el nivel ya fue otorgada. */
  hasClaimedLevelReward(levelNumber: number): boolean {
    if (this.hasCompletedLevelRecord(levelNumber)) {
      return true;
    }
    if (this.progressForLevel(levelNumber)?.recompensa_otorgada) {
      return true;
    }
    return (this.burned.state.rewardedLevels ?? []).includes(levelNumber);
  }

  private registerLevelNumbers(levels: ReadonlyArray<Pick<BackendLevel, 'nivel_id' | 'numero'>>): void {
    levels.forEach((item) => {
      if (item.nivel_id && item.numero) {
        this.knownLevelNumbers.set(item.nivel_id, item.numero);
      }
    });
  }

  private progressLevelNumber(progress: BackendProgress): number | null {
    const known = this.knownLevelNumbers.get(progress.nivel);
    if (known !== undefined) {
      return known;
    }
    const byCurrent = this.levels().find((item) => item.nivel_id === progress.nivel)?.numero;
    if (byCurrent !== undefined) {
      return byCurrent;
    }
    const normalizedTitle = progress.nivel_titulo.trim().toLowerCase();
    return this.levels().find((item) => item.titulo.trim().toLowerCase() === normalizedTitle)?.numero ?? null;
  }

  private progressForLevel(levelNumber: number): BackendProgress | null {
    if (levelNumber === 1) {
      const levelOneProgress = this.progress();
      if (levelOneProgress) {
        return levelOneProgress;
      }
    }
    const levelId = this.levelDetailFor(levelNumber)?.nivel_id ??
      this.levels().find((item) => item.numero === levelNumber)?.nivel_id;
    return this.progresses().find(
      (item) => (levelId && item.nivel === levelId) || this.progressLevelNumber(item) === levelNumber,
    ) ?? null;
  }

  private unlockedLevelNumbers(): Set<number> {
    const unlocked = new Set<number>([1]);
    for (const lvl of [1, 2, 3, 4, 5] as const) {
      if (unlocked.has(lvl) && this.isLevelCurrentlyCompleted(lvl)) {
        unlocked.add(lvl + 1);
      }
    }
    return unlocked;
  }

  private recordLevelNumber(record: BackendLevelRecord): number | null {
    const known = this.knownLevelNumbers.get(record.nivel);
    if (known !== undefined) {
      return known;
    }
    const byCurrent = this.levels().find((item) => item.nivel_id === record.nivel)?.numero;
    if (byCurrent !== undefined) {
      return byCurrent;
    }
    const normalizedTitle = record.nivel_titulo.trim().toLowerCase();
    return this.levels().find((item) => item.titulo.trim().toLowerCase() === normalizedTitle)?.numero ?? null;
  }

  private prefetchUnlockedDetails(levels: BackendLevel[]): void {
    const unlocked = this.unlockedLevelNumbers();
    levels.forEach((item) => {
      if (item.numero === 2 && unlocked.has(2) && !this.levelTwo()) {
        this.loadLevelTwoData().subscribe({ error: () => undefined });
      } else if (item.numero >= 3 && !this.burned.has(item.numero) && unlocked.has(item.numero)) {
        this.loadLevelData(item.numero).subscribe({ error: () => undefined });
      }
    });
  }

  private applyLevelReset(
    levelNumber: number,
    resetProgress: BackendProgress | null,
    resetAt: string,
  ): void {
    if (levelNumber === 1 && resetProgress) {
      this.progress.set(resetProgress);
    }

    this.progresses.update((items) => {
      const updated = items.map((item) => {
        const num = this.progressLevelNumber(item);
        if (num === levelNumber && resetProgress) {
          return resetProgress;
        }
        if (num !== null && num > levelNumber) {
          return {
            ...item,
            estado: 'BLOQUEADO' as const,
            fecha_inicio: null,
            fecha_finalizacion: null,
            fecha_reinicio: resetAt,
            ejercicios_completados: 0,
          };
        }
        return item;
      });
      if (resetProgress && !updated.some((item) => item.nivel === resetProgress.nivel)) {
        return [resetProgress, ...updated];
      }
      return updated;
    });

    if (this.burned.enabled) {
      const affectedBurnedNumbers = [3, 4, 5, 6].filter((num) => num >= levelNumber);
      const affectedExerciseIds = new Set<string>();
      for (const num of affectedBurnedNumbers) {
        this.burned.detail(num)?.ejercicios.forEach((ex) => affectedExerciseIds.add(ex.ejercicio_id));
      }

      const removedPending = this.burned.state.pending.filter((item) => item.level >= levelNumber);
      if (removedPending.length) {
        const removedSoles = removedPending.reduce((sum, item) => sum + (item.soles || 0), 0);
        this.burned.state.soles = Math.max(0, this.burned.state.soles - removedSoles);
        const unsyncedRewardedExercises = new Set(
          removedPending
            .filter((item) => item.kind === 'attempt' && item.soles > 0 && item.ejercicio)
            .map((item) => item.ejercicio!),
        );
        const unsyncedRewardedLevels = new Set(
          removedPending
            .filter((item) => item.kind === 'finalize' && item.soles > 0)
            .map((item) => item.level),
        );
        this.burned.state.rewarded = this.burned.state.rewarded.filter(
          (id) => !unsyncedRewardedExercises.has(id),
        );
        this.burned.state.rewardedLevels = this.burned.state.rewardedLevels.filter(
          (lvl) => !unsyncedRewardedLevels.has(lvl),
        );
        this.burned.state.pending = this.burned.state.pending.filter((item) => item.level < levelNumber);
        this.pendingSync.set(this.burned.state.pending.length);
      }

      const removedAttemptIds = new Set(
        this.burned.state.attempts
          .filter((attempt) => affectedExerciseIds.has(attempt.ejercicio))
          .map((attempt) => attempt.intento_id),
      );
      if (removedAttemptIds.size) {
        this.burned.state.attempts = this.burned.state.attempts.filter(
          (attempt) => !removedAttemptIds.has(attempt.intento_id),
        );
        this.attempts.update((attempts) =>
          attempts.filter((attempt) => !removedAttemptIds.has(attempt.intento_id)),
        );
      }

      this.burned.state.records = this.burned.state.records.filter((record) => {
        const num = this.recordLevelNumber(record);
        return num === null || num < levelNumber;
      });

      for (const num of affectedBurnedNumbers) {
        const existing = this.burnedProgressOf(num);
        if (num === levelNumber && resetProgress) {
          this.burned.state.progresses = [
            resetProgress,
            ...this.burned.state.progresses.filter((item) => item.nivel !== resetProgress.nivel),
          ];
        } else if (existing || num === levelNumber) {
          const base = this.burnedNewProgress(num, num === levelNumber ? 'DISPONIBLE' : 'BLOQUEADO');
          const nextProgress: BackendProgress = {
            ...base,
            fecha_inicio: null,
            fecha_finalizacion: null,
            fecha_reinicio: resetAt,
            ejercicios_completados: 0,
          };
          this.burned.state.progresses = [
            nextProgress,
            ...this.burned.state.progresses.filter((item) => item.nivel !== nextProgress.nivel),
          ];
        }
      }
      this.burned.save();
      this.progresses.update((items) => this.withBurnedProgresses(items));
    }

    this.levelRecords.update((records) =>
      records.filter((record) => {
        const num = this.recordLevelNumber(record);
        return num === null || num < levelNumber;
      }),
    );

    if (levelNumber <= 1) {
      this.questService.restartLevelOne();
    }
    if (levelNumber <= 2) {
      this.questService.resetLevelTwoPassportState(false);
    }
    this.questService.resetLevelHubSearchState(false);

    const avatar = this.avatar();
    if (avatar) {
      this.syncAvatarToPlayer(avatar);
    }
    this.syncFrontendState(levelNumber === 1);
  }

  private syncFrontendState(syncZone: boolean = false): void {
    const levelOne = this.level();
    if (levelOne) {
      const progress = this.progress();
      const resetAt = progress?.fecha_reinicio ? Date.parse(progress.fecha_reinicio) : 0;
      const levelExerciseIds = new Set(levelOne.ejercicios.map((exercise) => exercise.ejercicio_id));
      const currentAttempts = this.attempts().filter((attempt) =>
        levelExerciseIds.has(attempt.ejercicio) &&
        (!resetAt || Date.parse(attempt.fecha_hora) > resetAt),
      );
      const completedExerciseIds = new Set(
        currentAttempts.filter((attempt) => attempt.completado).map((attempt) => attempt.ejercicio),
      );

      const bagExercise = levelOne.ejercicios.find((exercise) => exercise.tipo === 'BUSCAR_OBJETOS');
      const matchingExercise = levelOne.ejercicios.find((exercise) => exercise.tipo === 'UNIR_CON_LINEAS');
      const wordSearchExercise = levelOne.ejercicios.find((exercise) => exercise.tipo === 'SOPA_DE_LETRAS');
      const oralExercises = levelOne.ejercicios.filter((exercise) =>
        exercise.tipo === 'ORAL' && exercise.obligatorio,
      );
      let questStep = 0;
      const bagCompleted = !!bagExercise && completedExerciseIds.has(bagExercise.ejercicio_id);
      const wordSearchCompleted = !!wordSearchExercise &&
        completedExerciseIds.has(wordSearchExercise.ejercicio_id);
      const matchingCompleted = !!matchingExercise &&
        completedExerciseIds.has(matchingExercise.ejercicio_id);
      if (bagCompleted) {
        questStep = 2;
        if (wordSearchCompleted) {
          questStep = 3;
          if (matchingCompleted) {
            questStep = 4;
            if (oralExercises.length > 0 && oralExercises.every((exercise) =>
              completedExerciseIds.has(exercise.ejercicio_id),
            )) {
              questStep = 5;
            }
          }
        }
      }

      const completedLevel = progress?.estado === 'COMPLETADO';
      const started = !!progress && progress.estado !== 'DISPONIBLE' && progress.estado !== 'BLOQUEADO';
      this.questService.syncProgressFromBackend(questStep, completedLevel, started, syncZone);
    }

    const unlockedLevels = this.unlockedLevelNumbers();
    const completedLevels = this.toCompletedLevels(this.levelRecords(), unlockedLevels);

    this.gameService.syncBackendRecords(
      this.toAllLevelsHistory(unlockedLevels),
      completedLevels,
      Array.from(unlockedLevels),
    );
    const avatar = this.avatar();
    if (avatar) {
      this.syncAvatarToPlayer(avatar);
    }
  }

  private syncAvatarToPlayer(avatar: BackendAvatar): void {
    // Los soles ganados en los niveles 3-6 quemados se suman al saldo que devuelve el backend.
    this.playerService.setServerSoles(avatar.soles + this.burned.state.soles);
    this.playerService.syncBackendAttributes(avatar.elementos);
  }

  private toAllLevelsHistory(unlockedLevels: Set<number>): ActivityHistoryItem[] {
    const levels: BackendLevelDetail[] = [];
    for (const num of [1, 2, 3, 4, 5, 6]) {
      if (!unlockedLevels.has(num)) {
        continue;
      }
      const detail = this.levelDetailFor(num);
      if (detail) {
        levels.push(detail);
      }
    }
    const items = levels.flatMap((detail) => this.toLevelHistory(detail));
    return items.sort((a, b) => (b.levelId ?? 1) - (a.levelId ?? 1));
  }

  private toLevelHistory(levelDetail: BackendLevelDetail): ActivityHistoryItem[] {
    const levelNumber = levelDetail.numero;
    const progress = this.progressForLevel(levelNumber);
    if (progress?.estado === 'BLOQUEADO') {
      return [];
    }
    const resetAt = progress?.fecha_reinicio ? Date.parse(progress.fecha_reinicio) : 0;
    const levelExerciseIds = new Set(levelDetail.ejercicios.map((exercise) => exercise.ejercicio_id));
    const currentAttempts = this.attempts().filter((attempt) =>
      levelExerciseIds.has(attempt.ejercicio) &&
      (!resetAt || Date.parse(attempt.fecha_hora) > resetAt),
    );
    const completedIds = new Set(
      currentAttempts.filter((attempt) => attempt.completado).map((attempt) => attempt.ejercicio),
    );

    const groupDefs: Array<{
      key: 'search' | 'word_search' | 'matching' | 'speaking';
      types: ExerciseType[];
      activityType: ActivityType;
      fallbackLabel: string;
    }> = [
      { key: 'search', types: ['BUSCAR_OBJETOS'], activityType: 'suitcase_search', fallbackLabel: 'Búsqueda' },
      { key: 'word_search', types: ['SOPA_DE_LETRAS'], activityType: 'word_search', fallbackLabel: 'Sopa de Letras' },
      { key: 'matching', types: ['UNIR_CON_LINEAS'], activityType: 'multiple_choice', fallbackLabel: 'Unir con Líneas' },
      { key: 'speaking', types: ['ORAL', 'SELECCION'], activityType: 'listening_speaking', fallbackLabel: 'Speaking' },
    ];

    const activityTitlesByLevel: Record<number, Partial<Record<'search' | 'word_search' | 'matching' | 'speaking', string>>> = {
      1: {
        search: 'Búsqueda del Equipaje',
        word_search: 'Clima de Lima (Sopa de Letras)',
        matching: 'Familia y Ocupaciones',
        speaking: 'Speaking',
      },
      2: {
        search: 'Búsqueda del Pasaporte',
        matching: 'Viajeros y Países',
        word_search: 'Pasatiempos (Sopa de Letras)',
        speaking: 'Speaking — Itinerario',
      },
      3: {
        search: 'Búsqueda de la Cámara',
        matching: 'Horario del Tour',
        word_search: 'Transportes (Sopa de Letras)',
        speaking: 'Speaking — Tiempo Libre',
      },
      4: {
        search: 'Álbum de Recuerdos',
        word_search: 'Pasado Simple (Sopa de Letras)',
        matching: 'Fotos del Día',
        speaking: 'Speaking — Recuerdos del Día',
      },
      5: {
        search: 'Folleto del Inti Raymi',
        matching: 'Actividades del Inti Raymi',
        word_search: 'Animales (Sopa de Letras)',
        speaking: 'Speaking — Sobre tu País',
      },
      6: {
        search: 'Chullo de Machu Picchu',
        word_search: 'Comida (Sopa de Letras)',
        matching: 'Platos del Restaurante',
        speaking: 'Speaking — Machu Picchu',
      },
    };

    const orderedGroups = groupDefs
      .map((def) => {
        const groupExercises = levelDetail.ejercicios.filter(
          (exercise) => exercise.obligatorio && def.types.includes(exercise.tipo),
        );
        const minOrder = groupExercises.length
          ? Math.min(...groupExercises.map((exercise) => exercise.orden))
          : Number.MAX_SAFE_INTEGER;
        return { ...def, groupExercises, minOrder };
      })
      .filter((group) => group.groupExercises.length > 0)
      .sort((a, b) => a.minOrder - b.minOrder);

    return orderedGroups.flatMap((group, index) => {
      if (!group.groupExercises.every((exercise) => completedIds.has(exercise.ejercicio_id))) {
        return [];
      }

      const exerciseIds = new Set(group.groupExercises.map((exercise) => exercise.ejercicio_id));
      const groupAttempts = currentAttempts.filter((attempt) => exerciseIds.has(attempt.ejercicio));
      const completedAttempts = groupAttempts.filter((attempt) => attempt.completado);
      const bestPerExercise = group.groupExercises.map((exercise) =>
        completedAttempts
          .filter((attempt) => attempt.ejercicio === exercise.ejercicio_id)
          .reduce((best, attempt) => Math.max(best, Number(attempt.puntuacion)), 0),
      );
      const averagePercent = bestPerExercise.reduce((sum, val) => sum + val, 0) / Math.max(1, group.groupExercises.length);
      const rawScore = Math.round(averagePercent / 5);
      const attemptsCount = groupAttempts.length;
      const grade = this.gameService.calculateGradeFromAttempts(attemptsCount);
      const score = rawScore || grade.score;
      const latestAttempt = groupAttempts.reduce<BackendAttempt | undefined>(
        (latest, attempt) =>
          !latest || Date.parse(attempt.fecha_hora) > Date.parse(latest.fecha_hora) ? attempt : latest,
        undefined,
      );
      const label = activityTitlesByLevel[levelNumber]?.[group.key] ?? group.fallbackLabel;
      const syncNote = latestAttempt?.estado_sincronizacion === 'LOCAL'
        ? 'Guardado localmente (pendiente de sincronización).'
        : 'Resultado sincronizado con el backend.';

      return [{
        id: `backend_${levelNumber}_${group.activityType}`,
        levelId: levelNumber,
        activityType: group.activityType,
        title: `Actividad ${index + 1}: ${label}`,
        score,
        maxScore: 20,
        attempts: attemptsCount,
        gradeLabel: score >= 18 ? 'Excelente' : score >= 15 ? 'Muy bien' : score >= 12 ? 'Bien' : 'Aprobado',
        mistakesCount: Math.max(0, attemptsCount - completedAttempts.length),
        completed: true,
        notes: `${levelDetail.titulo} • ${syncNote}`,
        timestamp: latestAttempt
          ? new Date(latestAttempt.fecha_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : '',
      }];
    });
  }

  private toCompletedLevels(
    records: BackendLevelRecord[],
    unlockedLevels: Set<number>,
  ): CompletedLevelRecord[] {
    const grouped = new Map<number, {
      latest: BackendLevelRecord;
      solesAwarded: number;
    }>();

    records.forEach((record) => {
      const levelNumber = this.recordLevelNumber(record);
      if (levelNumber === null || !unlockedLevels.has(levelNumber)) {
        return;
      }
      const progress = this.progressForLevel(levelNumber);
      if (!progress || progress.estado !== 'COMPLETADO') {
        return;
      }
      const resetAt = progress.fecha_reinicio ? Date.parse(progress.fecha_reinicio) : 0;
      if (resetAt && Date.parse(record.fecha_finalizacion) <= resetAt) {
        return;
      }
      const existing = grouped.get(levelNumber);
      if (!existing) {
        grouped.set(levelNumber, {
          latest: record,
          solesAwarded: record.soles_ganados ?? 0,
        });
        return;
      }
      const isNewer = Date.parse(record.fecha_finalizacion) >= Date.parse(existing.latest.fecha_finalizacion);
      grouped.set(levelNumber, {
        latest: isNewer ? record : existing.latest,
        solesAwarded: Math.max(existing.solesAwarded, record.soles_ganados ?? 0),
      });
    });

    return Array.from(grouped.entries())
      .sort(([a], [b]) => a - b)
      .map(([levelNumber, { latest, solesAwarded }]) => {
        const detail = this.levelDetailFor(levelNumber);
        const progress = this.progressForLevel(levelNumber);
        const exerciseCount = detail
          ? detail.ejercicios.filter((exercise) => exercise.obligatorio).length
          : (progress?.ejercicios_totales || 4);
        const averageScore = Math.min(
          20,
          Math.round((Number(latest.puntaje_total) / Math.max(1, exerciseCount) / 5) * 10) / 10,
        );
        return {
          levelId: levelNumber,
          levelName: latest.nivel_titulo,
          completedAt: new Date(latest.fecha_finalizacion).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          solesAwarded,
          averageScore,
          maxScore: 20,
        };
      });
  }

  private asArray<T>(response: ApiCollection<T> | T[]): T[] {
    return Array.isArray(response) ? response : response.results;
  }

  // ---------------------------------------------------------------------------
  // Niveles 3-6 con ejercicios "quemados": progreso, corrección y recompensas locales
  // (se activa/desactiva en data/burned-levels.config.ts).
  // ---------------------------------------------------------------------------

  /** Añade los niveles quemados a la lista de niveles que devolvió el backend. */
  private withBurnedLevels(levels: BackendLevel[]): BackendLevel[] {
    const burned = this.burned.levelSummaries();
    if (!burned.length) {
      return levels;
    }
    const burnedNumbers = new Set(burned.map((level) => level.numero));
    return [...levels.filter((level) => !burnedNumbers.has(level.numero)), ...burned];
  }

  private withBurnedProgresses(progresses: BackendProgress[]): BackendProgress[] {
    if (!this.burned.enabled) {
      return progresses;
    }
    const local = this.burned.state.progresses;
    const localLevelNumbers = new Set(
      local
        .map((item) => this.progressLevelNumber(item))
        .filter((num): num is number => num !== null),
    );
    const filtered = progresses
      .filter((item) => {
        const num = this.progressLevelNumber(item);
        return num === null || !localLevelNumbers.has(num);
      })
      .map((item) => {
        const num = this.progressLevelNumber(item);
        if (num !== null && this.burned.has(num)) {
          return { ...item, nivel: this.burned.detail(num)!.nivel_id };
        }
        return item;
      });
    return [...filtered, ...local];
  }

  private burnedLevelNumberOf(levelId: string): number | null {
    return this.withBurnedLevels([]).find((level) => level.nivel_id === levelId)?.numero ?? null;
  }

  private burnedSaveProgress(progress: BackendProgress): void {
    this.burned.state.progresses = [
      progress,
      ...this.burned.state.progresses.filter((item) => item.nivel !== progress.nivel),
    ];
    this.burned.save();
    this.progresses.update((items) => [progress, ...items.filter((item) => item.nivel !== progress.nivel)]);
  }

  private burnedProgressOf(levelNumber: number): BackendProgress | null {
    const levelId = this.burned.detail(levelNumber)?.nivel_id;
    return this.burned.state.progresses.find((item) => item.nivel === levelId) ?? null;
  }

  private burnedCompletedIds(levelNumber: number): Set<string> {
    const level = this.burned.detail(levelNumber);
    const progress = this.burnedProgressOf(levelNumber);
    const resetAt = progress?.fecha_reinicio ? Date.parse(progress.fecha_reinicio) : 0;
    const ids = new Set(level?.ejercicios.map((exercise) => exercise.ejercicio_id) ?? []);
    return new Set(
      this.burned.state.attempts
        .filter((attempt) =>
          attempt.completado && ids.has(attempt.ejercicio) &&
          (!resetAt || Date.parse(attempt.fecha_hora) > resetAt),
        )
        .map((attempt) => attempt.ejercicio),
    );
  }

  private burnedNewProgress(levelNumber: number, estado: BackendProgress['estado']): BackendProgress {
    const level = this.burned.detail(levelNumber)!;
    const previous = this.burnedProgressOf(levelNumber);
    const now = new Date().toISOString();
    return {
      progreso_id: previous?.progreso_id ?? `burned-progress-${levelNumber}`,
      nivel: level.nivel_id,
      nivel_titulo: level.titulo,
      estado,
      fecha_inicio: previous?.fecha_inicio ?? now,
      fecha_finalizacion: null,
      fecha_reinicio: previous?.fecha_reinicio ?? null,
      ejercicios_completados: previous?.ejercicios_completados ?? 0,
      ejercicios_totales: level.ejercicios.filter((exercise) => exercise.obligatorio).length,
    };
  }

  private burnedStart(levelNumber: number): BackendProgress {
    const existing = this.burnedProgressOf(levelNumber);
    if (existing && (existing.estado === 'EN_PROGRESO' || existing.estado === 'COMPLETADO')) {
      this.progresses.update((items) => [existing, ...items.filter((item) => item.nivel !== existing.nivel)]);
      return existing;
    }
    const progress = this.burnedNewProgress(levelNumber, 'EN_PROGRESO');
    progress.fecha_inicio = new Date().toISOString();
    this.burnedSaveProgress(progress);
    return progress;
  }

  private burnedReset(levelNumber: number): BackendProgress {
    const base = this.burnedNewProgress(levelNumber, 'DISPONIBLE');
    const resetAt = new Date().toISOString();
    const progress: BackendProgress = {
      ...base,
      fecha_inicio: null,
      fecha_finalizacion: null,
      fecha_reinicio: resetAt,
      ejercicios_completados: 0,
    };
    this.applyLevelReset(levelNumber, progress, resetAt);
    return progress;
  }

  private burnedFinalize(levelNumber: number): FinalizeLevelResult {
    const level = this.burned.detail(levelNumber)!;
    const progress = this.burnedProgressOf(levelNumber);
    const previousRecord = this.burned.state.records
      .filter((record) => record.nivel === level.nivel_id)
      .sort((a, b) => Date.parse(b.fecha_finalizacion) - Date.parse(a.fecha_finalizacion))[0];
    if (progress?.estado === 'COMPLETADO' && previousRecord) {
      return { ...previousRecord, soles_ganados: 0 };
    }
    if (!progress || progress.estado === 'BLOQUEADO') {
      throw new Error('Este nivel todavía está bloqueado.');
    }

    const required = level.ejercicios.filter((exercise) => exercise.obligatorio);
    const completed = this.burnedCompletedIds(levelNumber);
    const pending = required.filter((exercise) => !completed.has(exercise.ejercicio_id));
    if (pending.length) {
      throw new Error(
        'Debes completar todos los ejercicios antes de finalizar el nivel. Pendientes: ' +
        pending.map((exercise) => `${exercise.enunciado || exercise.tipo} (orden ${exercise.orden})`).join(', ') + '.',
      );
    }

    const resetAt = progress.fecha_reinicio ? Date.parse(progress.fecha_reinicio) : 0;
    const requiredIds = new Set(required.map((exercise) => exercise.ejercicio_id));
    const attempts = this.burned.state.attempts.filter((attempt) =>
      requiredIds.has(attempt.ejercicio) && (!resetAt || Date.parse(attempt.fecha_hora) > resetAt),
    );
    const bestScores = new Map<string, number>();
    attempts.filter((attempt) => attempt.completado).forEach((attempt) => {
      bestScores.set(attempt.ejercicio, Math.max(bestScores.get(attempt.ejercicio) ?? 0, Number(attempt.puntuacion)));
    });
    const alreadyRewarded =
      (this.burned.state.rewardedLevels ?? []).includes(levelNumber) || Boolean(previousRecord);
    const reward = alreadyRewarded ? 0 : 100;
    const record: BackendLevelRecord & { soles_ganados: number } = {
      registro_id: `burned-record-${levelNumber}-${Date.now()}`,
      nivel: level.nivel_id,
      nivel_titulo: level.titulo,
      fecha_finalizacion: new Date(Math.max(Date.now(), resetAt + 1)).toISOString(),
      puntaje_total: Array.from(bestScores.values()).reduce((sum, value) => sum + value, 0),
      cantidad_aciertos: new Set(attempts.filter((attempt) => attempt.es_correcto).map((attempt) => attempt.ejercicio)).size,
      cantidad_errores: attempts.filter((attempt) => !attempt.es_correcto).length,
      soles_ganados: reward,
    };
    this.burned.state.records = [record, ...this.burned.state.records];
    if (reward > 0 && !this.burned.state.rewardedLevels.includes(levelNumber)) {
      this.burned.state.rewardedLevels = [...this.burned.state.rewardedLevels, levelNumber];
    }
    this.burned.state.soles += reward;
    this.enqueueSync({
      kind: 'finalize',
      level: levelNumber,
      fecha_hora: record.fecha_finalizacion,
      soles: reward,
      status: 'PENDIENTE',
    });
    this.burnedSaveProgress({
      ...progress,
      estado: 'COMPLETADO',
      fecha_finalizacion: record.fecha_finalizacion,
      ejercicios_completados: required.length,
      recompensa_otorgada: true,
    });
    if (this.burned.has(levelNumber + 1)) {
      const nextProgress = this.burnedProgressOf(levelNumber + 1);
      if (!nextProgress || nextProgress.estado === 'BLOQUEADO') {
        this.burnedSaveProgress(this.burnedNewProgress(levelNumber + 1, 'DISPONIBLE'));
      }
    }
    this.levelRecords.update((records) => [record, ...records.filter((item) => item.registro_id !== record.registro_id)]);
    this.syncFrontendState();
    const avatar = this.avatar();
    if (avatar) {
      this.syncAvatarToPlayer(avatar);
    }
    return record;
  }

  /** Registra un intento local, aplica la regla de ejercicios previos y entrega la recompensa una vez. */
  private burnedRecordAttempt(
    exerciseId: string,
    levelNumber: number,
    result: { puntuacion: number; es_correcto: boolean; completado: boolean; retroalimentacion: string | null },
    type: ExerciseType,
    submission?: AttemptSubmission,
  ): BackendAttempt {
    const level = this.burned.detail(levelNumber)!;
    const exercise = level.ejercicios.find((item) => item.ejercicio_id === exerciseId)!;
    let progress = this.burnedProgressOf(levelNumber);
    if (!progress || progress.estado === 'DISPONIBLE') {
      progress = this.burnedStart(levelNumber);
    }

    const completedIds = this.burnedCompletedIds(levelNumber);
    const pendingPrevious = level.ejercicios
      .filter((item) => item.obligatorio && item.orden < exercise.orden && !completedIds.has(item.ejercicio_id));
    if (pendingPrevious.length) {
      throw new Error(`Completa primero el ejercicio obligatorio anterior: ${pendingPrevious.map((item) => item.enunciado).join(', ')}.`);
    }

    let soles = 0;
    if (result.completado && !this.burned.state.rewarded.includes(exerciseId)) {
      soles = exercise.recompensa_soles;
      this.burned.state.rewarded = [...this.burned.state.rewarded, exerciseId];
      this.burned.state.soles += soles;
    }
    const resetAt = progress.fecha_reinicio ? Date.parse(progress.fecha_reinicio) : 0;
    const attempt: BackendAttempt = {
      intento_id: newAttemptId(),
      ejercicio: exerciseId,
      tipo_intento: type,
      fecha_hora: new Date(Math.max(Date.now(), resetAt + 1)).toISOString(),
      completado: result.completado,
      es_correcto: result.es_correcto,
      puntuacion: result.puntuacion,
      estado_sincronizacion: 'LOCAL',
      retroalimentaciones: result.es_correcto
        ? []
        : [{
          retroalimentacion_id: `burned-feedback-${Date.now()}`,
          tipo: 'INCORRECTA',
          mensaje_es: result.retroalimentacion ?? 'La respuesta no es correcta. Revisa la explicación e inténtalo de nuevo.',
          explicacion: '',
        }],
      created: true,
      soles_ganados: soles,
    };
    this.burned.state.attempts = [attempt, ...this.burned.state.attempts];
    if (submission) {
      this.enqueueSync({
        kind: 'attempt',
        level: levelNumber,
        intento_id: attempt.intento_id,
        ejercicio: exerciseId,
        submission,
        fecha_hora: attempt.fecha_hora,
        soles,
        status: 'PENDIENTE',
      });
    }
    const nowCompleted = this.burnedCompletedIds(levelNumber).size;
    this.burnedSaveProgress({ ...progress, ejercicios_completados: nowCompleted });
    this.attempts.update((attempts) => [attempt, ...attempts]);
    this.syncFrontendState();
    const avatar = this.avatar();
    if (avatar) {
      this.syncAvatarToPlayer(avatar);
    }
    this.burned.save();
    void this.syncBurned();
    return attempt;
  }

  private burnedSubmit(submission: AttemptSubmission): BackendAttempt {
    const found = this.burned.findExercise(submission.ejercicio)!;
    if (found.exercise.tipo === 'ORAL') {
      throw new Error('Los ejercicios orales no están disponibles en los niveles 3-6 (ahora son de selección).');
    }
    const result = evaluateBurnedSubmission(found.exercise, found.keys, submission);
    return this.burnedRecordAttempt(
      found.exercise.ejercicio_id,
      found.level,
      result,
      found.exercise.tipo,
      submission,
    );
  }

  purchaseElement(elementId: string): Observable<{
    elemento: BackendAvatarElement;
    comprado: boolean;
    soles: number;
  }> {
    return this.http.post<{
      elemento: BackendAvatarElement;
      comprado: boolean;
      soles: number;
    }>(`${this.apiUrl}/avatars/shop/elements/${elementId}/purchase/`, {}).pipe(
      tap((result) => {
        this.avatar.update((avatar) => avatar ? {
          ...avatar,
          soles: result.soles,
          elementos: [
            result.elemento,
            ...avatar.elementos.filter((element) =>
              element.avatar_elemento_id !== result.elemento.avatar_elemento_id,
            ),
          ],
        } : avatar);
        const avatar = this.avatar();
        if (avatar) this.syncAvatarToPlayer(avatar);
      }),
    );
  }

  equipElement(avatarElementId: string, equipped: boolean): Observable<BackendAvatarElement> {
    return this.http.patch<BackendAvatarElement>(`${this.apiUrl}/avatars/elements/${avatarElementId}/`, {
      equipado: equipped,
    }).pipe(
      tap((element) => {
        this.avatar.update((avatar) => avatar ? {
          ...avatar,
          elementos: [
            element,
            ...avatar.elementos
              .filter((item) => item.avatar_elemento_id !== element.avatar_elemento_id)
              .map((item) =>
                element.equipado && item.categoria === element.categoria
                  ? { ...item, equipado: false }
                  : item,
              ),
          ],
        } : avatar);
        const avatar = this.avatar();
        if (avatar) this.syncAvatarToPlayer(avatar);
      }),
    );
  }

  shopElementByKey(key: string): BackendShopElement | null {
    return this.shop()
      .flatMap((store) => store.elementos)
      .find((element) => element.recurso_visual === key) ?? null;
  }

  ownedAvatarElement(elementId: string): BackendAvatarElement | null {
    return this.avatar()?.elementos.find((element) => element.elemento_id === elementId) ?? null;
  }

  private requireLevelId(): string {
    const levelId = this.level()?.nivel_id;
    if (!levelId) {
      throw new Error('El nivel no está cargado desde el backend.');
    }
    return levelId;
  }

  getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'No se pudo conectar con la API. Comprueba que el backend esté en ejecución y que apiBaseUrl sea correcto.';
      }
      if (error.status === 401) {
        return 'Tu sesión ya no es válida. Cierra sesión e inicia de nuevo.';
      }
      if (error.status >= 500) {
        return 'El backend no pudo cargar los datos. Comprueba la conexión a la base de datos y los registros del servidor.';
      }
    }

    if (typeof error === 'object' && error !== null && 'error' in error) {
      const body = error.error;
      if (Array.isArray(body)) {
        return this.formatErrorValue(body);
      }
      if (typeof body === 'object' && body !== null) {
        if ('detail' in body) {
          return this.formatErrorValue(body.detail);
        }
        const messages = Object.entries(body).map(
          ([field, value]) => `${field}: ${this.formatErrorValue(value)}`,
        );
        if (messages.length) {
          return messages.join(' ');
        }
      }
    }
    if (error instanceof Error) {
      return error.message;
    }
    return 'No se pudo cargar el contenido del juego desde el backend.';
  }

  private formatErrorValue(value: unknown): string {
    if (Array.isArray(value)) {
      return value.map((item) => this.formatErrorValue(item)).filter(Boolean).join(' ');
    }
    if (typeof value === 'object' && value !== null) {
      return Object.entries(value)
        .map(([field, detail]) => `${field}: ${this.formatErrorValue(detail)}`)
        .join(' ');
    }
    return String(value);
  }
}
