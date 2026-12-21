import { createHubSearchFlow } from '../../../features/game/dialogues/level-hub-flow';
import { levelSixScript } from '../../../features/game/dialogues/level-six-dialogues';

/** Flujo de la actividad de búsqueda del nivel 6: diálogos previos y de cierre del guion. */
export const levelSixSearchFlow = createHubSearchFlow(levelSixScript);
