import { LEVEL_THREE_ASSETS } from '../../../utils/assets.constants';
import type { HubSearchConfig } from '../../../game/scenes/shared/level-hub.types';
import { levelThreeSearchFlow } from './level-3-flow';

/**
 * Búsqueda del nivel 3: objeto a encontrar, zonas de reemplazo y etapa de la escena.
 * Las zonas reales (objetivo y señuelos) llegan del backend en `contenido`; estos valores solo se
 * usan si el ejercicio no las trae. Coordenadas normalizadas (0..1), provisionales hasta tener el arte.
 */
export const LEVEL_3_SEARCH: HubSearchConfig = {
  objectLabel: "Cámara negra del turista",
  objectTextureKey: 'l3_search_object',
  objectAsset: LEVEL_THREE_ASSETS.objects.camera,
  stage: 'bedroom',
  flow: levelThreeSearchFlow,
  fallback: {
    target: { x: 0.62, y: 0.52, ancho: 0.1, alto: 0.1 },
    decoys: [
      { nombre: "Cámara blanca", x: 0.15, y: 0.62, ancho: 0.1, alto: 0.1, mensaje_error: "Hmm, that's not my camera. Mine is black." },
      { nombre: "Cámara en el otro cuarto", x: 0.82, y: 0.3, ancho: 0.1, alto: 0.1, mensaje_error: "That's not the right room. My camera is on the second floor, in the guest bedroom." },
      { nombre: "Cámara sobre el escritorio", x: 0.38, y: 0.42, ancho: 0.1, alto: 0.1, mensaje_error: "No, that's not it. It's in the guest bedroom, on the nightstand." },
    ],
  },
};
