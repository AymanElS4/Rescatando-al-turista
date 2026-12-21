import { LevelHubLevel } from '../../../services/quest.service';
import { LEVEL_3_SCENE_CONFIG } from '../level-three/level-three.config';
import { LEVEL_4_SCENE_CONFIG } from '../level-four/level-four.config';
import { LEVEL_5_SCENE_CONFIG } from '../level-five/level-five.config';
import { LEVEL_6_SCENE_CONFIG } from '../level-six/level-six.config';
import type { LevelHubSceneConfig } from './level-hub.types';

/** Configuración de escena por nivel (usada por la pantalla de carga y la selección de nivel). */
export const LEVEL_HUB_SCENE_CONFIGS: Record<LevelHubLevel, LevelHubSceneConfig> = {
  3: LEVEL_3_SCENE_CONFIG,
  4: LEVEL_4_SCENE_CONFIG,
  5: LEVEL_5_SCENE_CONFIG,
  6: LEVEL_6_SCENE_CONFIG,
};

export const LEVEL_HUB_SCENE_KEYS: readonly string[] = Object.values(LEVEL_HUB_SCENE_CONFIGS).map((c) => c.sceneKey);

export function hubConfigForScene(sceneKey: string): LevelHubSceneConfig | undefined {
  return Object.values(LEVEL_HUB_SCENE_CONFIGS).find((config) => config.sceneKey === sceneKey);
}
