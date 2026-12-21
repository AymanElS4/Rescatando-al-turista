import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import type {
  AttemptSubmission,
  BackendExercise,
  BackendLevel,
  BackendLevelDetail,
  ExerciseType,
} from './game-api.service';

/**
 * Sincronización (solo frontend) de los intentos locales de los niveles 3-6 con el backend.
 *
 * El contenido jugado es siempre el incrustado (burned-levels.data.ts), así que el juego
 * funciona sin conexión. Cada intento local se guarda en una cola persistente con un
 * `intento_id` UUID. Cuando hay red y el backend ya tiene importado el nivel, la cola se envía
 * en orden con los endpoints existentes (start -> attempts/submit -> finalize). Como el backend
 * trata `intento_id` de forma idempotente, reenviar tras un corte de red no duplica intentos.
 *
 * Los IDs incrustados NO son los de la base de datos del backend; por eso cada envío se traduce
 * por (tipo, orden) del ejercicio y por texto/orden de sus hijos. Es válido porque ambos salen
 * del mismo JSON (backend/apps/content/content_data/level_N.json).
 */

export interface PendingSyncItem {
  kind: 'attempt' | 'finalize';
  level: number;
  /** Solo `attempt`. */
  intento_id?: string;
  ejercicio?: string;
  submission?: AttemptSubmission;
  fecha_hora: string;
  /** Soles concedidos localmente por este elemento; se descuentan del saldo local al sincronizar. */
  soles: number;
  status: 'PENDIENTE' | 'RECHAZADO';
  error?: string;
}

export class SyncMappingError extends Error {}

function norm(text: string): string {
  return text.trim().toLowerCase();
}

function byOrder<T extends { orden: number }>(items: T[] | undefined): Map<number, T> {
  return new Map((items ?? []).map((item) => [item.orden, item]));
}

/**
 * Traduce un envío hecho con IDs incrustados a un envío con los IDs del backend.
 * Lanza `SyncMappingError` si el contenido del backend no coincide con el incrustado.
 */
export function mapSubmissionToBackend(
  local: BackendExercise,
  remote: BackendExercise,
  submission: AttemptSubmission,
): AttemptSubmission {
  const out: AttemptSubmission = { ejercicio: remote.ejercicio_id };

  if (local.tipo === 'SELECCION') {
    const localOption = local.opciones.find((item) => item.opcion_id === submission.opcion_seleccionada);
    const remoteOption = localOption
      ? remote.opciones.find((item) => norm(item.texto) === norm(localOption.texto))
      : undefined;
    if (!remoteOption) {
      throw new SyncMappingError('La opción elegida no existe en el backend (contenido distinto).');
    }
    out.opcion_seleccionada = remoteOption.opcion_id;
    return out;
  }

  if (local.tipo === 'SOPA_DE_LETRAS') {
    const remoteWords = new Map((remote.sopa_letras?.palabras ?? []).map((item) => [norm(item.palabra), item]));
    const localWords = new Map((local.sopa_letras?.palabras ?? []).map((item) => [item.palabra_id, item]));
    out.palabras_encontradas = (submission.palabras_encontradas ?? []).map((found) => {
      const word = localWords.get(found.palabra_id);
      const target = word ? remoteWords.get(norm(word.palabra)) : undefined;
      if (!target) {
        throw new SyncMappingError('Una palabra de la sopa no existe en el backend (contenido distinto).');
      }
      return { ...found, palabra_id: target.palabra_id };
    });
    if (submission.matriz) {
      out.matriz = submission.matriz;
    }
    return out;
  }

  if (local.tipo === 'UNIR_CON_LINEAS') {
    const localSentences = new Map((local.unir_lineas?.enunciados ?? []).map((item) => [item.enunciado_union_id, item]));
    const remoteSentences = byOrder(remote.unir_lineas?.enunciados);
    const localElements = new Map((local.unir_lineas?.elementos ?? []).map((item) => [item.elemento_id, item]));
    const remoteElements = new Map(
      (remote.unir_lineas?.elementos ?? []).map((item) => [`${item.categoria}:${item.orden}`, item]),
    );
    const element = (id: string | null | undefined): string | null => {
      if (!id) return null;
      const source = localElements.get(id);
      const target = source ? remoteElements.get(`${source.categoria}:${source.orden}`) : undefined;
      if (!target) {
        throw new SyncMappingError('Un elemento de “unir con líneas” no existe en el backend (contenido distinto).');
      }
      return target.elemento_id;
    };
    out.respuestas_union = (submission.respuestas_union ?? []).map((answer) => {
      const sentence = localSentences.get(answer.enunciado_union_id);
      const target = sentence ? remoteSentences.get(sentence.orden) : undefined;
      if (!target) {
        throw new SyncMappingError('Un enunciado de “unir con líneas” no existe en el backend (contenido distinto).');
      }
      return {
        enunciado_union_id: target.enunciado_union_id,
        personaje: element(answer.personaje) as string,
        ocupacion: element(answer.ocupacion),
        lugar: element(answer.lugar),
        pais: element(answer.pais),
      };
    });
    return out;
  }

  if (local.tipo === 'BUSCAR_OBJETOS') {
    const localObjects = new Map((local.busqueda_objetos?.objetos ?? []).map((item) => [item.objeto_id, item]));
    const remoteObjects = byOrder(remote.busqueda_objetos?.objetos);
    out.objetos_encontrados = (submission.objetos_encontrados ?? []).map((found) => {
      const object = localObjects.get(found.objeto_id);
      const target = object ? remoteObjects.get(object.orden) : undefined;
      if (!target) {
        throw new SyncMappingError('Un objeto de la búsqueda no existe en el backend (contenido distinto).');
      }
      // el backend admite como máximo 5 decimales (DecimalField 6,5)
      return { objeto_id: target.objeto_id, x: Number(found.x.toFixed(5)), y: Number(found.y.toFixed(5)) };
    });
    return out;
  }

  throw new SyncMappingError('Tipo de ejercicio no sincronizable.');
}

/** Busca el ejercicio equivalente del backend (mismo tipo y orden). */
export function findRemoteExercise(
  remoteLevel: BackendLevelDetail,
  type: ExerciseType,
  order: number,
): BackendExercise | undefined {
  return remoteLevel.ejercicios.find((exercise) => exercise.tipo === type && exercise.orden === order);
}

/** UUID v4 para `intento_id` (el backend lo valida como UUID). */
export function newAttemptId(): string {
  const cryptoApi = (globalThis as { crypto?: Crypto }).crypto;
  if (cryptoApi?.randomUUID) {
    return cryptoApi.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (cryptoApi?.getRandomValues) {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`;
}

export interface SyncStore {
  state: {
    pending: PendingSyncItem[];
    soles: number;
    attempts: Array<{ intento_id: string; estado_sincronizacion: string }>;
  };
  detail(levelNumber: number): BackendLevelDetail | null;
  save(): void;
}

export interface SyncReport {
  sent: number;
  rejected: number;
  pending: number;
  offline: boolean;
  message: string | null;
}

function collection<T>(response: T[] | { results: T[] }): T[] {
  return Array.isArray(response) ? response : response.results ?? [];
}

function describeError(error: unknown): string {
  if (error instanceof SyncMappingError) return error.message;
  if (error instanceof HttpErrorResponse) {
    const body = error.error as { detail?: unknown } | string | null;
    if (body && typeof body === 'object' && typeof body.detail === 'string') return body.detail;
    if (body && typeof body === 'object') return JSON.stringify(body).slice(0, 240);
    return `Error ${error.status} del servidor.`;
  }
  return error instanceof Error ? error.message : 'Error desconocido.';
}

/**
 * Envía la cola pendiente al backend. Procesa los niveles en orden y, dentro de cada nivel, los
 * elementos en orden cronológico; ante el primer fallo detiene ese nivel (los siguientes
 * dependen de él). Un corte de red (status 0) o un 5xx detiene toda la sincronización.
 */
export class BurnedSyncRunner {
  private running: Promise<SyncReport> | null = null;

  constructor(
    private readonly http: HttpClient,
    private readonly apiUrl: string,
    private readonly store: SyncStore,
    /** Se llama tras sincronizar al menos un elemento (para refrescar saldo/avatar). */
    private readonly onProgress: () => void = () => undefined,
  ) {}

  pendingCount(): number {
    return this.store.state.pending.length;
  }

  flush(): Promise<SyncReport> {
    if (!this.running) {
      this.running = this.run().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  private async run(): Promise<SyncReport> {
    const report: SyncReport = { sent: 0, rejected: 0, pending: this.pendingCount(), offline: false, message: null };
    if (!report.pending) {
      return report;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      report.offline = true;
      return report;
    }

    let summaries: BackendLevel[];
    try {
      summaries = collection(await firstValueFrom(
        this.http.get<BackendLevel[] | { results: BackendLevel[] }>(`${this.apiUrl}/content/levels/`),
      ));
    } catch (error) {
      report.offline = this.isNetworkError(error);
      report.message = describeError(error);
      return report;
    }

    const levels = [...new Set(this.store.state.pending.map((item) => item.level))].sort((a, b) => a - b);
    for (const level of levels) {
      const summary = summaries.find((item) => item.numero === level);
      if (!summary) {
        report.message = `El backend todavía no tiene importado el nivel ${level}.`;
        continue;
      }
      let remote: BackendLevelDetail;
      try {
        remote = await firstValueFrom(
          this.http.get<BackendLevelDetail>(`${this.apiUrl}/content/levels/${summary.nivel_id}/`),
        );
      } catch (error) {
        report.message = describeError(error);
        if (this.isNetworkError(error) || this.isServerError(error) || this.isAuthError(error)) {
          report.offline = this.isNetworkError(error);
          break;
        }
        continue;
      }

      let started = false;
      const items = this.store.state.pending.filter((item) => item.level === level);
      for (const item of items) {
        try {
          if (!started) {
            await firstValueFrom(this.http.post(`${this.apiUrl}/progress/levels/${summary.nivel_id}/start/`, {}));
            started = true;
          }
          if (item.kind === 'attempt') {
            await this.sendAttempt(item, remote);
          } else {
            await firstValueFrom(this.http.post(`${this.apiUrl}/progress/levels/${summary.nivel_id}/finalize/`, {}));
          }
          this.complete(item);
          report.sent++;
        } catch (error) {
          report.message = describeError(error);
          if (this.isNetworkError(error) || this.isServerError(error) || this.isAuthError(error)) {
            report.offline = this.isNetworkError(error);
            report.pending = this.pendingCount();
            this.store.save();
            return report;
          }
          item.status = 'RECHAZADO';
          item.error = report.message;
          report.rejected++;
          break;
        }
      }
    }

    this.store.save();
    report.pending = this.pendingCount();
    if (report.sent) {
      this.onProgress();
    }
    return report;
  }

  private async sendAttempt(item: PendingSyncItem, remote: BackendLevelDetail): Promise<void> {
    const local = this.store.detail(item.level)?.ejercicios.find((exercise) => exercise.ejercicio_id === item.ejercicio);
    if (!local || !item.submission || !item.intento_id) {
      throw new SyncMappingError('El intento local está incompleto.');
    }
    const target = findRemoteExercise(remote, local.tipo, local.orden);
    if (!target) {
      throw new SyncMappingError(`El backend no tiene el ejercicio ${local.tipo} (orden ${local.orden}).`);
    }
    const body = { ...mapSubmissionToBackend(local, target, item.submission), intento_id: item.intento_id };
    await firstValueFrom(this.http.post(`${this.apiUrl}/progress/attempts/submit/`, body));
  }

  private complete(item: PendingSyncItem): void {
    const state = this.store.state;
    state.pending = state.pending.filter((candidate) => candidate !== item);
    state.soles = Math.max(0, state.soles - (item.soles || 0));
    if (item.kind === 'attempt') {
      const attempt = state.attempts.find((candidate) => candidate.intento_id === item.intento_id);
      if (attempt) {
        attempt.estado_sincronizacion = 'SINCRONIZADO';
      }
    }
    this.store.save();
  }

  private isNetworkError(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 0;
  }

  private isAuthError(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 401;
  }

  private isServerError(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status >= 500;
  }
}
