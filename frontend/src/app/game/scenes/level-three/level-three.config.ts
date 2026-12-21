import { LEVEL_THREE_ASSETS } from '../../../utils/assets.constants';
import { levelThreeScript } from '../../../features/game/dialogues/level-three-dialogues';
import { LEVEL_3_SEARCH } from '../../../activities/search/nivel-3/level-3-search.config';
import type { LevelHubSceneConfig } from '../shared/level-hub.types';

/** Escena del nivel 3: etapas del guion y actividad de búsqueda. Los recursos visuales llegarán después. */
export const LEVEL_3_SCENE_CONFIG: LevelHubSceneConfig = {
  level: 3,
  sceneKey: 'LevelThreeScene',
  script: levelThreeScript,
  touristLabel: 'Turista',
  initialStage: 'bedroom',
  search: LEVEL_3_SEARCH,
  stages: {
    bedroom: {
      backgroundKey: 'l3_bg_bedroom',
      backgroundAsset: LEVEL_THREE_ASSETS.backgrounds.bedroom,
      title: "Habitación del hotel",
      fallbackColor: 0x8b7355,
      npcs: [],
      touristX: 0.52,
      touristY: 0.78,
    },
    living_room: {
      backgroundKey: 'l3_bg_living_room',
      backgroundAsset: LEVEL_THREE_ASSETS.backgrounds.livingRoom,
      title: "Sala del hotel",
      fallbackColor: 0x9a7b5a,
      npcs: [
        { textureKey: 'l3_receptionist', asset: LEVEL_THREE_ASSETS.sprites.receptionist, label: "Recepcionista", x: 0.445, y: 0.618, width: 54, height: 55 },
      ],
      touristX: 0.5,
      touristY: 0.78,
    },
    transport_stop: {
      backgroundKey: 'l3_bg_transport_stop',
      backgroundAsset: LEVEL_THREE_ASSETS.backgrounds.transportStop,
      title: "Parada de transporte",
      fallbackColor: 0x6b8e9b,
      npcs: [],
      touristX: 0.5,
      touristY: 0.72,
    },
    viewpoint: {
      backgroundKey: 'l3_bg_viewpoint',
      backgroundAsset: LEVEL_THREE_ASSETS.backgrounds.viewpoint,
      title: "Mirador",
      fallbackColor: 0x7aa86b,
      npcs: [],
      touristX: 0.67,
      touristY: 0.8,
    },
  },
};
