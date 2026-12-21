import { GAME_HUD_ASSETS, LEVEL_TWO_ASSETS } from '../../../utils/assets.constants';
import type { LevelHubSceneConfig } from './level-hub.types';

/** Claves de textura compartidas por todas las escenas de los niveles 3 a 6. */
export const HUB_GUIDE_KEY = 'l2_guide';
export const HUB_TOURIST_KEY = 'l2_tourist';

/** Lista [clave, ruta] de los recursos que necesita una escena hub (HUD, personajes y etapas). */
export function hubAssetEntries(config: LevelHubSceneConfig): Array<[string, string]> {
  const entries: Array<[string, string]> = [
    [HUB_GUIDE_KEY, LEVEL_TWO_ASSETS.sprites.guide],
    [HUB_TOURIST_KEY, LEVEL_TWO_ASSETS.sprites.tourist],
    ['btn_retroceder', GAME_HUD_ASSETS.backButton],
    ['btn_menu_nivel1', GAME_HUD_ASSETS.activityMenuButton],
    ['btn_pausa', GAME_HUD_ASSETS.pauseButton],
    ['act_1', GAME_HUD_ASSETS.activity1],
    ['act_2', GAME_HUD_ASSETS.activity2],
    ['act_3', GAME_HUD_ASSETS.activity3],
    ['act_4', GAME_HUD_ASSETS.activity4],
    [config.search.objectTextureKey, config.search.objectAsset],
  ];
  Object.values(config.stages).forEach((stage) => {
    entries.push([stage.backgroundKey, stage.backgroundAsset]);
    stage.npcs.forEach((npc) => entries.push([npc.textureKey, npc.asset]));
  });
  return entries;
}
