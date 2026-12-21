import { LEVEL_SIX_ASSETS } from '../../../utils/assets.constants';
import type { HubSearchConfig } from '../../../game/scenes/shared/level-hub.types';
import { levelSixSearchFlow } from './level-6-flow';

/**
 * Búsqueda del nivel 6: objeto a encontrar, zonas de reemplazo y etapa de la escena.
 * Las zonas reales (objetivo y señuelos) llegan del backend en `contenido`; estos valores solo se
 * usan si el ejercicio no las trae. Coordenadas normalizadas (0..1), provisionales hasta tener el arte.
 */
export const LEVEL_6_SEARCH: HubSearchConfig = {
  objectLabel: "Chullo del turista",
  objectTextureKey: 'l6_search_object',
  objectAsset: LEVEL_SIX_ASSETS.objects.chullo,
  stage: 'trail',
  flow: levelSixSearchFlow,
  fallback: {
    target: { x: 0.46, y: 0.6, ancho: 0.1, alto: 0.12 },
    decoys: [
      { nombre: "Chullo sin pompón rojo", x: 0.12, y: 0.58, ancho: 0.1, alto: 0.12, mensaje_error: "That's not it. My chullo has a red pom-pom on top…" },
      { nombre: "Chullo de algodón", x: 0.74, y: 0.5, ancho: 0.1, alto: 0.12, mensaje_error: "No, this isn't mine. It's made of cotton, not alpaca wool." },
      { nombre: "Gorro moderno", x: 0.3, y: 0.34, ancho: 0.1, alto: 0.12, mensaje_error: "That isn't my chullo. It doesn't look traditional, let's keep searching…" },
    ],
  },
};
