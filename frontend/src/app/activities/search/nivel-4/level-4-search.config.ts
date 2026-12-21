import { LEVEL_FOUR_ASSETS } from '../../../utils/assets.constants';
import type { HubSearchConfig } from '../../../game/scenes/shared/level-hub.types';
import { levelFourSearchFlow } from './level-4-flow';

/**
 * Búsqueda del nivel 4: objeto a encontrar, zonas de reemplazo y etapa de la escena.
 * Las zonas reales (objetivo y señuelos) llegan del backend en `contenido`; estos valores solo se
 * usan si el ejercicio no las trae. Coordenadas normalizadas (0..1), provisionales hasta tener el arte.
 */
export const LEVEL_4_SEARCH: HubSearchConfig = {
  objectLabel: "Foto de la tienda de souvenirs",
  objectTextureKey: 'l4_search_object',
  objectAsset: LEVEL_FOUR_ASSETS.objects.souvenirPhoto,
  stage: 'lounge',
  flow: levelFourSearchFlow,
  fallback: {
    target: { x: 0.38, y: 0.3, ancho: 0.22, alto: 0.25 },
    decoys: [
      { nombre: "Foto del restaurante", x: 0.08, y: 0.28, ancho: 0.22, alto: 0.25, mensaje_error: "No, that's not the photo I took at the souvenir shop…" },
      { nombre: "Foto de la iglesia", x: 0.68, y: 0.3, ancho: 0.22, alto: 0.25, mensaje_error: "Hmm, I didn't take that one today. Let's look again." },
      { nombre: "Foto de otra tienda", x: 0.38, y: 0.62, ancho: 0.22, alto: 0.25, mensaje_error: "In my photo, a man bought a key ring… this one is different." },
    ],
  },
};
