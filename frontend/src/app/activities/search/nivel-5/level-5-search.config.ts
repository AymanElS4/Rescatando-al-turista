import { LEVEL_FIVE_ASSETS } from '../../../utils/assets.constants';
import type { HubSearchConfig } from '../../../game/scenes/shared/level-hub.types';
import { levelFiveSearchFlow } from './level-5-flow';

/**
 * Búsqueda del nivel 5: objeto a encontrar, zonas de reemplazo y etapa de la escena.
 * Las zonas reales (objetivo y señuelos) llegan del backend en `contenido`; estos valores solo se
 * usan si el ejercicio no las trae. Coordenadas normalizadas (0..1), provisionales hasta tener el arte.
 */
export const LEVEL_5_SEARCH: HubSearchConfig = {
  objectLabel: "Folleto del Inti Raymi",
  objectTextureKey: 'l5_search_object',
  objectAsset: LEVEL_FIVE_ASSETS.objects.brochure,
  stage: 'main_square',
  flow: levelFiveSearchFlow,
  fallback: {
    target: { x: 0.7, y: 0.58, ancho: 0.12, alto: 0.16 },
    decoys: [
      { nombre: "Folleto sobre otro festival", x: 0.12, y: 0.55, ancho: 0.12, alto: 0.16, mensaje_error: "That's not my brochure. Mine is about Inti Raymi." },
      { nombre: "Folleto sin trajes coloridos", x: 0.4, y: 0.66, ancho: 0.12, alto: 0.16, mensaje_error: "This brochure doesn't have colourful costumes on the cover. Mine does." },
      { nombre: "Folleto sin dibujo del sol", x: 0.28, y: 0.4, ancho: 0.12, alto: 0.16, mensaje_error: "No, this isn't it. My brochure has a picture of the sun, let's keep looking…" },
    ],
  },
};
