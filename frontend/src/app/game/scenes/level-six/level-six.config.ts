import { LEVEL_SIX_ASSETS } from '../../../utils/assets.constants';
import { levelSixScript } from '../../../features/game/dialogues/level-six-dialogues';
import { LEVEL_6_SEARCH } from '../../../activities/search/nivel-6/level-6-search.config';
import type { LevelHubSceneConfig } from '../shared/level-hub.types';

/** Escena del nivel 6: etapas del guion y actividad de búsqueda. Los recursos visuales llegarán después. */
export const LEVEL_6_SCENE_CONFIG: LevelHubSceneConfig = {
  level: 6,
  sceneKey: 'LevelSixScene',
  script: levelSixScript,
  touristLabel: 'Turista',
  initialStage: 'trail',
  search: LEVEL_6_SEARCH,
  stages: {
    trail: {
      backgroundKey: 'l6_bg_trail',
      backgroundAsset: LEVEL_SIX_ASSETS.backgrounds.trail,
      title: "Sendero de Machu Picchu",
      fallbackColor: 0x7f9c8b,
      npcs: [],
      touristX: 0.67,
      touristY: 0.67,
    },
    restaurant: {
      backgroundKey: 'l6_bg_restaurant',
      backgroundAsset: LEVEL_SIX_ASSETS.backgrounds.restaurant,
      title: "Restaurante",
      fallbackColor: 0xa9825f,
      npcs: [
        { textureKey: 'l6_waitress', asset: LEVEL_SIX_ASSETS.sprites.waitress, label: "Mesera", x: 0.5, y: 0.55, width: 54, height: 55 },
      ],
      touristX: 0.67,
      touristY: 0.67,
    },
    citadel: {
      backgroundKey: 'l6_bg_citadel',
      backgroundAsset: LEVEL_SIX_ASSETS.backgrounds.citadel,
      title: "Ciudadela",
      fallbackColor: 0x8aa27a,
      npcs: [],
      touristX: 0.67,
      touristY: 0.67,
    },
  },
};
