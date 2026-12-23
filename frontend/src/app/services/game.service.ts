import { Injectable, signal, effect } from '@angular/core';
import {
  GameScreen,
  GameSettings,
  ActivityHistoryItem,
  ActivityType,
  CompletedLevelRecord,
  ModuleInfo,
} from '../models/game.models';
import { MODULES_DATA } from '../data/modules.data';
import { BURNED_STORAGE_KEY } from '../data/burned-levels.config';
import { AudioSynthesisService } from './audio.service';

export interface FeedbackModalState {
  title: string;
  message: string;
  englishPhrase?: string;
  isSuccess: boolean;
  tip?: string;
  tipLabel?: string;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  onRetry?: () => void;
  onContinue?: () => void;
  onSecondaryAction?: () => void;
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
  public completedLevels = signal<CompletedLevelRecord[]>(this.loadCompletedLevels());
  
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

    effect(() => {
      try {
        localStorage.setItem('rpg_completed_levels', JSON.stringify(this.completedLevels()));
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

  private loadCompletedLevels(): CompletedLevelRecord[] {
    try {
      const saved = localStorage.getItem('rpg_completed_levels');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  }

  public calculateGradeFromAttempts(attempts: number): { score: number; maxScore: number; label: string } {
    const safeAttempts = Math.max(1, Math.floor(attempts));
    let score = 20;
    let label = 'Excelente';

    if (safeAttempts === 1) {
      score = 20;
      label = 'Excelente';
    } else if (safeAttempts === 2) {
      score = 17;
      label = 'Muy bien';
    } else if (safeAttempts === 3) {
      score = 14;
      label = 'Bien';
    } else {
      score = Math.max(11, 20 - (safeAttempts - 1) * 3);
      label = 'Aprobado';
    }

    return { score, maxScore: 20, label };
  }

  public recordActivityGrade(params: {
    levelId: number;
    activityType: ActivityType;
    title: string;
    attempts: number;
    notes: string;
  }): { score: number; maxScore: number; label: string } {
    const safeAttempts = Math.max(1, Math.floor(params.attempts));
    const grade = this.calculateGradeFromAttempts(safeAttempts);
    const record: ActivityHistoryItem = {
      id: `act_${params.levelId}_${params.activityType}`,
      levelId: params.levelId,
      activityType: params.activityType,
      title: params.title,
      score: grade.score,
      maxScore: grade.maxScore,
      attempts: safeAttempts,
      gradeLabel: grade.label,
      mistakesCount: Math.max(0, safeAttempts - 1),
      completed: true,
      notes: params.notes,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    this.history.update(prev => {
      const filtered = prev.filter(
        item => !((item.levelId ?? 1) === params.levelId && item.activityType === params.activityType),
      );
      return [record, ...filtered];
    });

    return grade;
  }

  public recordLevelCompleted(levelId: number, levelName: string, solesAwarded: number): CompletedLevelRecord {
    const levelActivities = this.history().filter(item => (item.levelId ?? 1) === levelId && item.completed);
    const avg =
      levelActivities.length > 0
        ? Math.round(
            (levelActivities.reduce((sum, a) => sum + (a.score / Math.max(1, a.maxScore)) * 20, 0) /
              levelActivities.length) *
              10,
          ) / 10
        : 20;

    const existing = this.completedLevels().find(l => l.levelId === levelId);
    const record: CompletedLevelRecord = {
      levelId,
      levelName,
      completedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      solesAwarded: Math.max(existing?.solesAwarded ?? 0, solesAwarded),
      averageScore: avg,
      maxScore: 20,
    };

    this.completedLevels.update(prev => [record, ...prev.filter(l => l.levelId !== levelId)]);
    return record;
  }

  public isLevelCompleted(levelId: number): boolean {
    return this.completedLevels().some(l => l.levelId === levelId);
  }

  public syncBackendRecords(
    history: ActivityHistoryItem[],
    completedLevels: CompletedLevelRecord[],
    unlockedLevelIds: number[],
  ): void {
    this.history.set(history);
    this.completedLevels.set(completedLevels);
    const unlocked = new Set([1, ...unlockedLevelIds]);
    this.modules.update((modules) =>
      modules.map((module) => ({ ...module, isUnlocked: unlocked.has(module.id) })),
    );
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

  public resetLocalLevelProgress(levelId: number): void {
    this.history.update((items) => items.filter((item) => (item.levelId ?? 1) < levelId));
    this.completedLevels.update((items) => items.filter((item) => item.levelId < levelId));
    this.modules.update((mods) =>
      mods.map((m) => (m.id > levelId ? { ...m, isUnlocked: false } : m)),
    );
  }

  public resetAllProgress(): void {
    try {
      localStorage.removeItem('rpg_modules');
      localStorage.removeItem('rpg_player');
      localStorage.removeItem('rpg_quest');
      localStorage.removeItem('rpg_history');
      localStorage.removeItem('rpg_completed_levels');
      localStorage.removeItem('rpg_avatar_customized');
      localStorage.removeItem(BURNED_STORAGE_KEY);
    } catch {}
    this.modules.set(MODULES_DATA);
    this.history.set([]);
    this.completedLevels.set([]);
    this.screen.set('main_menu');
    this.isPauseOpen.set(false);
  }
}
