import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import {
  Observable,
  TimeoutError,
  catchError,
  finalize,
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

  private levelTwoDataRequest?: Observable<BackendLevelDetail>;

  loadGameData(): Observable<void> {
    this.loading.set(true);
    this.loadError.set(null);

    return this.http.get<ApiCollection<BackendLevel> | BackendLevel[]>(`${this.apiUrl}/content/levels/`).pipe(
      map((response) => this.asArray(response)),
      switchMap((levels) => {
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
            const progress = data.progressList.find((item) => item.nivel === levelOne.nivel_id) ?? null;
            this.levels.set(levels);
            this.progress.set(progress);
            this.progresses.set(data.progressList);
            this.attempts.set(data.attempts);
            this.levelRecords.set(data.records.filter((record) => record.nivel === levelOne.nivel_id));
            this.avatar.set(data.avatar);
            this.shop.set(data.shop);
            this.syncAvatarToPlayer(data.avatar);
            this.syncFrontendState(true);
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
          tap((detail) => this.levelTwo.set(detail)),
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
      tap((progress) => this.progresses.update((items) => [
        progress,
        ...items.filter((item) => item.nivel !== progress.nivel),
      ])),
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
      tap((progress) => this.progresses.update((items) => [
        progress,
        ...items.filter((item) => item.nivel !== progress.nivel),
      ])),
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
        this.progress.set(progress);
        this.progresses.update((items) => [
          progress,
          ...items.filter((item) => item.nivel !== progress.nivel),
        ]);
        this.questService.restartLevelOne();
        this.syncFrontendState(true);
      }),
    );
  }

  submitAttempt(submission: AttemptSubmission): Observable<BackendAttempt> {
    return this.http.post<BackendAttempt>(`${this.apiUrl}/progress/attempts/submit/`, submission).pipe(
      tap((attempt) => {
        this.attempts.update((attempts) => [attempt, ...attempts]);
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
          items.map((item) => item.nivel === levelId ? { ...item, estado: 'COMPLETADO' } : item),
        );
      }),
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
          this.progress.set({ ...progress, estado: 'COMPLETADO' });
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

  private syncFrontendState(syncZone: boolean = false): void {
    const level = this.level();
    if (!level) {
      return;
    }

    const progress = this.progress();
    const resetAt = progress?.fecha_reinicio ? Date.parse(progress.fecha_reinicio) : 0;
    const levelExerciseIds = new Set(level.ejercicios.map((exercise) => exercise.ejercicio_id));
    const currentAttempts = this.attempts().filter((attempt) =>
      levelExerciseIds.has(attempt.ejercicio) &&
      (!resetAt || Date.parse(attempt.fecha_hora) > resetAt),
    );
    const completedExerciseIds = new Set(
      currentAttempts.filter((attempt) => attempt.completado).map((attempt) => attempt.ejercicio),
    );

    const bagExercise = level.ejercicios.find((exercise) => exercise.tipo === 'BUSCAR_OBJETOS');
    const matchingExercise = level.ejercicios.find((exercise) => exercise.tipo === 'UNIR_CON_LINEAS');
    const wordSearchExercise = level.ejercicios.find((exercise) => exercise.tipo === 'SOPA_DE_LETRAS');
    const oralExercises = level.ejercicios.filter((exercise) =>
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

    const levelNumbers = new Map(this.levels().map((item) => [item.nivel_id, item.numero]));
    const unlockedIds = this.progresses()
      .filter((item) => item.estado !== 'BLOQUEADO')
      .map((item) => levelNumbers.get(item.nivel))
      .filter((number): number is number => number !== undefined);
    this.gameService.syncBackendRecords(
      this.toHistory(currentAttempts, level.ejercicios, completedExerciseIds),
      this.toCompletedLevels(
        this.levelRecords(),
        level.ejercicios.filter((exercise) => exercise.obligatorio).length,
      ),
      unlockedIds,
    );
    const avatar = this.avatar();
    if (avatar) {
      this.syncAvatarToPlayer(avatar);
    }
  }

  private syncAvatarToPlayer(avatar: BackendAvatar): void {
    this.playerService.setServerSoles(avatar.soles);
    this.playerService.syncBackendAttributes(avatar.elementos);
  }

  private toHistory(
    attempts: BackendAttempt[],
    exercises: BackendExercise[],
    completedIds: Set<string>,
  ): ActivityHistoryItem[] {
    const activityGroups: Array<{ type: ExerciseType[]; activityType: ActivityType; title: string }> = [
      { type: ['BUSCAR_OBJETOS'], activityType: 'suitcase_search', title: 'Actividad 1: Búsqueda del Equipaje' },
      { type: ['SOPA_DE_LETRAS'], activityType: 'word_search', title: 'Actividad 2: Clima de Lima (Sopa de Letras)' },
      { type: ['UNIR_CON_LINEAS'], activityType: 'multiple_choice', title: 'Actividad 3: Familia y Ocupaciones' },
      { type: ['ORAL'], activityType: 'listening_speaking', title: 'Actividad 4: Speaking' },
    ];

    return activityGroups.flatMap((group) => {
      const groupExercises = exercises.filter((exercise) =>
        exercise.obligatorio && group.type.includes(exercise.tipo),
      );
      if (!groupExercises.length || !groupExercises.every((exercise) => completedIds.has(exercise.ejercicio_id))) {
        return [];
      }

      const exerciseIds = new Set(groupExercises.map((exercise) => exercise.ejercicio_id));
      const groupAttempts = attempts.filter((attempt) => exerciseIds.has(attempt.ejercicio));
      const completedAttempts = groupAttempts.filter((attempt) => attempt.completado);
      const score = Math.round(
        completedAttempts.reduce((best, attempt) => Math.max(best, Number(attempt.puntuacion)), 0) /
          Math.max(1, groupExercises.length) / 5,
      );
      const attemptsCount = groupAttempts.length;
      const grade = this.gameService.calculateGradeFromAttempts(attemptsCount);
      const latestAttempt = groupAttempts[0];
      return [{
        id: `backend_${group.activityType}`,
        levelId: 1,
        activityType: group.activityType,
        title: group.title,
        score: score || grade.score,
        maxScore: 20,
        attempts: attemptsCount,
        gradeLabel: score >= 18 ? 'Excelente' : score >= 15 ? 'Muy bien' : score >= 12 ? 'Bien' : 'Aprobado',
        mistakesCount: Math.max(0, attemptsCount - completedAttempts.length),
        completed: true,
        notes: 'Resultado sincronizado con el backend.',
        timestamp: latestAttempt ? new Date(latestAttempt.fecha_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
      }];
    });
  }

  private toCompletedLevels(records: BackendLevelRecord[], exerciseCount: number): CompletedLevelRecord[] {
    return records.map((record) => ({
      levelId: 1,
      levelName: record.nivel_titulo,
      completedAt: new Date(record.fecha_finalizacion).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      solesAwarded: record.soles_ganados ?? 0,
      averageScore: Math.round(Number(record.puntaje_total) / Math.max(1, exerciseCount) / 5 * 10) / 10,
      maxScore: 20,
    }));
  }

  private asArray<T>(response: ApiCollection<T> | T[]): T[] {
    return Array.isArray(response) ? response : response.results;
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
            ...avatar.elementos.filter((item) =>
              item.avatar_elemento_id !== element.avatar_elemento_id &&
              !(element.equipado && item.categoria === element.categoria),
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
