import type { LevelHubLevel } from '../../services/quest.service';

export type LevelNumber = 1 | 2 | LevelHubLevel;

/**
 * Calcula qué niveles deben aparecer desbloqueados en el mapa.
 * Un nivel desbloqueado por progresión no vuelve a bloquearse al reiniciar un nivel anterior,
 * evitando huecos (p. ej. Nivel 2 bloqueado mientras Nivel 3 sigue disponible).
 */
export function computeMapUnlockState(
  levels: readonly LevelNumber[],
  isDone: (level: LevelNumber) => boolean,
  hasCompletionRecord: (level: LevelNumber) => boolean,
  isUnlockedInProgress: (level: LevelNumber) => boolean,
  unlockAllBurned: boolean,
): Map<LevelNumber, boolean> {
  const progressionUnlocked = new Map<LevelNumber, boolean>();
  levels.forEach((level, index) => {
    const prevLevel = index > 0 ? levels[index - 1] : null;
    const unlockedByProgress =
      index === 0 ||
      (prevLevel !== null && (isDone(prevLevel) || hasCompletionRecord(prevLevel))) ||
      isUnlockedInProgress(level);
    progressionUnlocked.set(level, unlockedByProgress);
  });

  for (let index = levels.length - 2; index >= 0; index--) {
    const current = levels[index];
    const next = levels[index + 1];
    if (progressionUnlocked.get(next)) {
      progressionUnlocked.set(current, true);
    }
  }

  const unlocked = new Map<LevelNumber, boolean>();
  levels.forEach((level) => {
    unlocked.set(
      level,
      progressionUnlocked.get(level) === true || (unlockAllBurned && level >= 3),
    );
  });
  return unlocked;
}
