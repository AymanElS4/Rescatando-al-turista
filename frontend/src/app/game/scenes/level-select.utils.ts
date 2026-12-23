import type { LevelHubLevel } from '../../services/quest.service';

export type LevelNumber = 1 | 2 | LevelHubLevel;

/**
 * Calcula qué niveles deben aparecer desbloqueados en el mapa.
 * Cada nivel posterior al 1 solo permanece accesible si todos los niveles anteriores
 * están completados actualmente (al reiniciar un nivel, los posteriores vuelven a bloquearse).
 */
export function computeMapUnlockState(
  levels: readonly LevelNumber[],
  isDone: (level: LevelNumber) => boolean,
  unlockAllBurned: boolean = false,
): Map<LevelNumber, boolean> {
  const unlocked = new Map<LevelNumber, boolean>();
  let chainUnlocked = true;
  levels.forEach((level, index) => {
    const isUnlockedByProgression = index === 0 || chainUnlocked;
    unlocked.set(
      level,
      isUnlockedByProgression || (unlockAllBurned && level >= 3),
    );
    chainUnlocked = isUnlockedByProgression && isDone(level);
  });
  return unlocked;
}
