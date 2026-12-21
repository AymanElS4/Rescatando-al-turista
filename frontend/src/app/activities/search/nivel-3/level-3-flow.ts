import { createHubSearchFlow } from '../../../features/game/dialogues/level-hub-flow';
import { levelThreeScript } from '../../../features/game/dialogues/level-three-dialogues';

/** Flujo de la actividad de búsqueda del nivel 3: diálogos previos y de cierre del guion. */
export const levelThreeSearchFlow = createHubSearchFlow(levelThreeScript);
