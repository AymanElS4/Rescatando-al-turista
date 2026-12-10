export type GameScreen = 'main_menu' | 'customizer' | 'world_map' | 'town_map';

export type ActivityType =
  | 'suitcase_search'
  | 'multiple_choice'
  | 'word_search'
  | 'listening_speaking';

export interface GameSettings {
  soundEnabled: boolean;
  sfxVolume: number;
  textSpeed: 'slow' | 'normal' | 'fast';
  isOnlineMode: boolean;
  phoneFrameView: boolean;
}

export interface ModuleInfo {
  id: number;
  title: string;
  name: string;
  subtitle: string;
  isUnlocked: boolean;
  stars: number;
  maxStars: number;
  description: string;
  thumbnail: string;
  locationName: string;
  topics: string[];
}

export interface ActivityHistoryItem {
  id: string;
  levelId?: number;
  activityType: ActivityType;
  title: string;
  score: number;
  maxScore: number;
  attempts?: number;
  gradeLabel?: string;
  mistakesCount?: number;
  completed: boolean;
  notes?: string;
  timestamp: string;
}

export interface CompletedLevelRecord {
  levelId: number;
  levelName: string;
  completedAt: string;
  solesAwarded: number;
  averageScore: number;
  maxScore: number;
}
