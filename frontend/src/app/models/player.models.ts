export type PlayerDirection = 'up' | 'down' | 'left' | 'right';
export type PlayerGender = 'male' | 'female';
export type PlayerHat = 'none' | 'chullo' | 'montera' | 'chullo_dorado' | 'sombrero' | 'gorra';
export type PlayerGlasses = 'none' | 'classic' | 'sunglasses';

export interface PlayerCustomization {
  name: string;
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  outfitColor: string;
  pantsColor?: string;
  hat: PlayerHat;
  glasses?: PlayerGlasses;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

export interface EquippedAttributes {
  gender: PlayerGender;
  headId: string;
  shirtId: string;
  pantsId: string;
  skinId: string;
}

export interface PlayerState {
  customization: PlayerCustomization;
  x: number;
  y: number;
  direction: PlayerDirection;
  isMoving: boolean;
  level: number;
  xp: number;
  coins: number;
  inventory: InventoryItem[];
  badges: Badge[];
  completedActivities: string[];
  rewardedLevelIds: number[];
  unlockedCustomizationIds: string[];
  equippedAttributes: EquippedAttributes;
}
