import { Injectable, signal, effect } from '@angular/core';
import { GameScreen, GameSettings, ActivityHistoryItem, ModuleInfo } from '../models/game.models';
import { MODULES_DATA } from '../data/modules.data';
import { AudioSynthesisService } from './audio.service';

export interface FeedbackModalState {
  title: string;
  message: string;
  englishPhrase?: string;
  isSuccess: boolean;
  tip?: string;
  onRetry?: () => void;
  onContinue?: () => void;
}

const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  sfxVolume: 0.6,
  textSpeed: 'fast',
  isOnlineMode: true,
  phoneFrameView: true
};

@Injectable({
  providedIn: 'root'
})
export class GameService {
  public screen = signal<GameScreen>('main_menu');
  public modules = signal<ModuleInfo[]>(this.loadModules());
  public currentModuleId = signal<number>(1);
  public settings = signal<GameSettings>(this.loadSettings());
  public history = signal<ActivityHistoryItem[]>(this.loadHistory());
  
  public feedbackModal = signal<FeedbackModalState | null>(null);
  public isPauseOpen = signal<boolean>(false);
  public isHistoryOpen = signal<boolean>(false);

  constructor(private audio: AudioSynthesisService) {
    this.audio.setEnabled(this.settings().soundEnabled);
    this.audio.setVolume(this.settings().sfxVolume);

    effect(() => {
      const set = this.settings();
      this.audio.setEnabled(set.soundEnabled);
      this.audio.setVolume(set.sfxVolume);
      try {
        localStorage.setItem('rpg_settings', JSON.stringify(set));
      } catch {}
    });

    effect(() => {
      try {
        localStorage.setItem('rpg_modules', JSON.stringify(this.modules()));
      } catch {}
    });

    effect(() => {
      try {
        localStorage.setItem('rpg_history', JSON.stringify(this.history()));
      } catch {}
    });
  }

  private loadModules(): ModuleInfo[] {
    try {
      const saved = localStorage.getItem('rpg_modules');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === MODULES_DATA.length) {
          return parsed;
        }
      }
    } catch {}
    return MODULES_DATA;
  }

  private loadSettings(): GameSettings {
    try {
      const saved = localStorage.getItem('rpg_settings');
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_SETTINGS;
  }

  private loadHistory(): ActivityHistoryItem[] {
    try {
      const saved = localStorage.getItem('rpg_history');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  }

  public setScreen(newScreen: GameScreen): void {
    this.screen.set(newScreen);
    this.audio.playClick();
  }

  public unlockModule(id: number): void {
    this.modules.update(mods => mods.map(m => m.id === id ? { ...m, isUnlocked: true } : m));
  }

  public updateSettings(newSettings: Partial<GameSettings>): void {
    this.settings.update(s => ({ ...s, ...newSettings }));
  }

  public toggleSound(): void {
    const nextVal = !this.settings().soundEnabled;
    this.updateSettings({ soundEnabled: nextVal });
    this.audio.playPop();
  }

  public addHistoryRecord(item: Omit<ActivityHistoryItem, 'id' | 'timestamp'>): void {
    const record: ActivityHistoryItem = {
      ...item,
      id: 'hist_' + Date.now(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    this.history.update(h => [record, ...h]);
  }

  public showFeedback(modal: FeedbackModalState): void {
    if (modal.isSuccess) {
      this.audio.playSuccess();
    } else {
      this.audio.playError();
    }
    this.feedbackModal.set(modal);
  }

  public closeFeedback(): void {
    this.audio.playClick();
    this.feedbackModal.set(null);
  }

  public resetAllProgress(): void {
    try {
      localStorage.removeItem('rpg_modules');
      localStorage.removeItem('rpg_player');
      localStorage.removeItem('rpg_quest');
      localStorage.removeItem('rpg_history');
      localStorage.removeItem('rpg_avatar_customized');
    } catch {}
    this.modules.set(MODULES_DATA);
    this.history.set([]);
    this.screen.set('main_menu');
    this.isPauseOpen.set(false);
  }
}
