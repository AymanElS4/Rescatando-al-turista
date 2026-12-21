import { createHubSearchFlow } from '../../../features/game/dialogues/level-hub-flow';
import { levelFiveScript } from '../../../features/game/dialogues/level-five-dialogues';

/** Flujo de la actividad de búsqueda del nivel 5: diálogos previos y de cierre del guion. */
export const levelFiveSearchFlow = createHubSearchFlow(levelFiveScript);
