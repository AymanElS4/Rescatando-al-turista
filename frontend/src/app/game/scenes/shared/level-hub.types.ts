import type { NormalizedRect } from '../../../services/game-api.service';
import type { LevelHubLevel } from '../../../services/quest.service';
import type { HubSearchFlow, LevelHubScript } from '../../../features/game/dialogues/level-hub-flow';

/** NPC fijo de una etapa (posición y tamaño como fracción 0..1 del lienzo / píxeles). */
export interface HubNpcDef {
  textureKey: string;
  asset: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Etapa visual de un nivel (fondo + NPCs + dónde se coloca al turista). */
export interface HubStageDef {
  backgroundKey: string;
  backgroundAsset: string;
  /** Texto que se muestra sobre el color de reemplazo mientras no exista el recurso visual. */
  title: string;
  /** Color del fondo de reemplazo. */
  fallbackColor: number;
  npcs: readonly HubNpcDef[];
  touristX: number;
  touristY: number;
}

/** Zona de búsqueda que se usa si el backend no entrega `contenido` (objetivo + señuelos). */
export interface HubSearchFallback {
  target: NormalizedRect;
  decoys: ReadonlyArray<NormalizedRect & { nombre: string; mensaje_error?: string }>;
}

/** Configuración propia de la actividad de búsqueda de cada nivel (ver `activities/search/nivel-N`). */
export interface HubSearchConfig {
  /** Nombre del objeto que debe encontrarse (se muestra en la zona si no hay recurso visual). */
  objectLabel: string;
  /** Recurso visual del objeto (opcional; se dibuja encima de la zona si carga). */
  objectTextureKey: string;
  objectAsset: string;
  fallback: HubSearchFallback;
  /** Etapa en la que ocurre la búsqueda. */
  stage: string;
  /** Flujo de diálogos de la actividad (inicio/cierre) atado al guion del nivel. */
  flow: HubSearchFlow;
}

export interface LevelHubSceneConfig {
  level: LevelHubLevel;
  sceneKey: string;
  script: LevelHubScript;
  stages: Record<string, HubStageDef>;
  initialStage: string;
  search: HubSearchConfig;
  touristLabel: string;
}
