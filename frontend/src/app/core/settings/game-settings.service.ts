import { Injectable, signal } from '@angular/core';

export interface GameSettings {
  soundEnabled: boolean;
  sfxVolume: number;
  phoneFrameView: boolean;
}

const STORAGE_KEY = 'rescatando_game_settings';
const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: false,
  sfxVolume: 0.5,
  phoneFrameView: false,
};

function isGameSettings(value: unknown): value is GameSettings {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const settings = value as Record<string, unknown>;
  return (
    typeof settings['soundEnabled'] === 'boolean' &&
    typeof settings['sfxVolume'] === 'number' &&
    Number.isFinite(settings['sfxVolume']) &&
    settings['sfxVolume'] >= 0 &&
    settings['sfxVolume'] <= 1 &&
    typeof settings['phoneFrameView'] === 'boolean'
  );
}

@Injectable({ providedIn: 'root' })
export class GameSettingsService {
  readonly error = signal<string | null>(null);
  readonly preferences = signal<GameSettings>(this.loadPreferences());

  update(changes: Partial<GameSettings>): void {
    const next = { ...this.preferences(), ...changes };
    if (!isGameSettings(next)) {
      throw new RangeError('Las preferencias de juego no son válidas.');
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      this.error.set('No se pudieron guardar los ajustes en este dispositivo.');
      return;
    }

    this.preferences.set(next);
    this.error.set(null);
  }

  private loadPreferences(): GameSettings {
    let saved: string | null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      this.error.set('No se pudieron leer los ajustes de este dispositivo.');
      return DEFAULT_SETTINGS;
    }

    if (saved === null) {
      return DEFAULT_SETTINGS;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(saved);
    } catch {
      this.error.set('Los ajustes guardados no se pudieron interpretar.');
      return DEFAULT_SETTINGS;
    }

    if (!isGameSettings(parsed)) {
      this.error.set('Los ajustes guardados no son válidos.');
      return DEFAULT_SETTINGS;
    }

    return parsed;
  }
}
