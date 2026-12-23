import { BURNED_LEVELS, BurnedLevelKeys } from '../data/burned-levels.data';
import { BURNED_LEVELS_ENABLED, BURNED_STORAGE_KEY } from '../data/burned-levels.config';
import type {
  BackendAttempt,
  BackendExercise,
  BackendLevel,
  BackendLevelDetail,
  BackendLevelRecord,
  BackendProgress,
} from './game-api.service';
import type { PendingSyncItem } from './burned-levels.sync';

export interface BurnedState {
  progresses: BackendProgress[];
  attempts: BackendAttempt[];
  records: BackendLevelRecord[];
  /** ejercicio_id cuya recompensa de soles ya se entregó (una sola vez por ejercicio). */
  rewarded: string[];
  /** Números de nivel cuya recompensa de finalización ya se entregó (una sola vez por nivel). */
  rewardedLevels: number[];
  /** Soles ganados localmente en los niveles 3-6 (se suman al saldo del backend). */
  soles: number;
  /** Cola de sincronización con el backend (ver burned-levels.sync.ts), en orden cronológico. */
  pending: PendingSyncItem[];
}

function emptyState(): BurnedState {
  return {
    progresses: [],
    attempts: [],
    records: [],
    rewarded: [],
    rewardedLevels: [],
    soles: 0,
    pending: [],
  };
}

/**
 * Datos y estado local de los niveles 3-6 "quemados". Clase simple (no Angular): la usa
 * `GameApiService`, que mantiene las señales y delega aquí la búsqueda de ejercicios y la
 * persistencia en localStorage.
 */
export class BurnedLevelsStore {
  readonly enabled = BURNED_LEVELS_ENABLED;
  state: BurnedState = emptyState();

  private readonly exerciseIndex = new Map<string, { level: number; exercise: BackendExercise; keys?: BurnedLevelKeys }>();
  private readonly levelById = new Map<string, number>();

  constructor() {
    if (!this.enabled) {
      return;
    }
    for (const [levelKey, level] of Object.entries(BURNED_LEVELS)) {
      const levelNumber = Number(levelKey);
      this.levelById.set(level.nivel.nivel_id, levelNumber);
      for (const exercise of level.nivel.ejercicios) {
        this.exerciseIndex.set(exercise.ejercicio_id, {
          level: levelNumber,
          exercise,
          keys: level.claves[exercise.ejercicio_id],
        });
      }
    }
    this.load();
  }

  has(levelNumber: number): boolean {
    return this.enabled && !!BURNED_LEVELS[levelNumber];
  }

  details(): Record<number, BackendLevelDetail> {
    if (!this.enabled) {
      return {};
    }
    return Object.fromEntries(
      Object.entries(BURNED_LEVELS).map(([key, level]) => [Number(key), level.nivel]),
    );
  }

  levelSummaries(): BackendLevel[] {
    if (!this.enabled) {
      return [];
    }
    return Object.values(BURNED_LEVELS).map(({ nivel }) => ({
      nivel_id: nivel.nivel_id,
      numero: nivel.numero,
      titulo: nivel.titulo,
      descripcion: nivel.descripcion,
    }));
  }

  detail(levelNumber: number): BackendLevelDetail | null {
    return this.has(levelNumber) ? BURNED_LEVELS[levelNumber].nivel : null;
  }

  findExercise(exerciseId: string): { level: number; exercise: BackendExercise; keys?: BurnedLevelKeys } | null {
    return this.exerciseIndex.get(exerciseId) ?? null;
  }

  save(): void {
    try {
      localStorage.setItem(BURNED_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      /* sin almacenamiento disponible: el progreso vive solo en memoria */
    }
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(BURNED_STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as Partial<BurnedState>;
      const records = parsed.records ?? [];
      const fallbackRewardedLevels = Array.from(
        new Set(
          records
            .map((record) => this.levelById.get(record.nivel))
            .filter((num): num is number => num !== undefined),
        ),
      );
      this.state = {
        progresses: parsed.progresses ?? [],
        attempts: parsed.attempts ?? [],
        records,
        rewarded: parsed.rewarded ?? [],
        rewardedLevels: Array.isArray(parsed.rewardedLevels)
          ? parsed.rewardedLevels
          : fallbackRewardedLevels,
        soles: parsed.soles ?? 0,
        pending: parsed.pending ?? [],
      };
    } catch {
      this.state = emptyState();
    }
  }
}
