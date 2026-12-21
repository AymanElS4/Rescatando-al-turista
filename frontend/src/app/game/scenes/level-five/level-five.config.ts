import { LEVEL_FIVE_ASSETS } from '../../../utils/assets.constants';
import { levelFiveScript } from '../../../features/game/dialogues/level-five-dialogues';
import { LEVEL_5_SEARCH } from '../../../activities/search/nivel-5/level-5-search.config';
import type { LevelHubSceneConfig } from '../shared/level-hub.types';

/** Escena del nivel 5: etapas del guion y actividad de búsqueda. Los recursos visuales llegarán después. */
export const LEVEL_5_SCENE_CONFIG: LevelHubSceneConfig = {
  level: 5,
  sceneKey: 'LevelFiveScene',
  script: levelFiveScript,
  touristLabel: 'Turista',
  initialStage: 'main_square',
  search: LEVEL_5_SEARCH,
  stages: {
    main_square: {
      backgroundKey: 'l5_bg_main_square',
      backgroundAsset: LEVEL_FIVE_ASSETS.backgrounds.mainSquare,
      title: "Plaza principal de Cusco",
      fallbackColor: 0xb08968,
      npcs: [],
      touristX: 0.67,
      touristY: 0.67,
    },
    tourism_office: {
      backgroundKey: 'l5_bg_tourism_office',
      backgroundAsset: LEVEL_FIVE_ASSETS.backgrounds.tourismOffice,
      title: "Oficina de turismo",
      fallbackColor: 0x9a7b5a,
      npcs: [
        { textureKey: 'l5_consultant', asset: LEVEL_FIVE_ASSETS.sprites.consultant, label: "Consultora", x: 0.5, y: 0.55, width: 54, height: 55 },
      ],
      touristX: 0.67,
      touristY: 0.67,
    },
    exhibition: {
      backgroundKey: 'l5_bg_exhibition',
      backgroundAsset: LEVEL_FIVE_ASSETS.backgrounds.exhibition,
      title: "Exposición de animales",
      fallbackColor: 0x6f9a6b,
      npcs: [],
      touristX: 0.67,
      touristY: 0.67,
    },
  },
};
