import { LEVEL_FOUR_ASSETS } from '../../../utils/assets.constants';
import { levelFourScript } from '../../../features/game/dialogues/level-four-dialogues';
import { LEVEL_4_SEARCH } from '../../../activities/search/nivel-4/level-4-search.config';
import type { LevelHubSceneConfig } from '../shared/level-hub.types';

/** Escena del nivel 4: etapas del guion y actividad de búsqueda. Los recursos visuales llegarán después. */
export const LEVEL_4_SCENE_CONFIG: LevelHubSceneConfig = {
  level: 4,
  sceneKey: 'LevelFourScene',
  script: levelFourScript,
  touristLabel: 'Turista',
  initialStage: 'lounge',
  search: LEVEL_4_SEARCH,
  stages: {
    lounge: {
      backgroundKey: 'l4_bg_lounge',
      backgroundAsset: LEVEL_FOUR_ASSETS.backgrounds.lounge,
      title: "Lounge del hotel",
      fallbackColor: 0x9a7b5a,
      npcs: [],
      touristX: 0.67,
      touristY: 0.74,
    },
  },
};
