import { createHubSearchFlow } from '../../../features/game/dialogues/level-hub-flow';
import { levelFourScript } from '../../../features/game/dialogues/level-four-dialogues';

/** Flujo de la actividad de búsqueda del nivel 4: diálogos previos y de cierre del guion. */
export const levelFourSearchFlow = createHubSearchFlow(levelFourScript);
