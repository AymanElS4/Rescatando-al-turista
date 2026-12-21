/**
 * Interruptores del modo híbrido de los niveles 3-6.
 *
 * - BURNED_LEVELS_ENABLED: `true` -> los niveles 3-6 usan los ejercicios incrustados en
 *   data/burned-levels.data.ts y se corrigen en el navegador (funciona con y sin conexión).
 *   `false` -> vuelve al flujo normal contra la API (tras `import_level_content`).
 * - BURNED_LEVELS_UNLOCK_ALL: `true` -> los niveles 3-6 aparecen desbloqueados en el selector
 *   aunque no se hayan completado los anteriores (útil para demostraciones).
 * - BURNED_LEVELS_SYNC_ENABLED: `true` -> los intentos locales de los niveles 3-6 se envían al
 *   backend cuando hay conexión (cola persistente, idempotente por `intento_id`). Si el backend
 *   no tiene importados esos niveles, los intentos quedan en cola y el juego sigue funcionando.
 *   Solo tiene efecto con BURNED_LEVELS_ENABLED = true.
 */
export const BURNED_LEVELS_ENABLED = true;
export const BURNED_LEVELS_UNLOCK_ALL = false;
export const BURNED_LEVELS_SYNC_ENABLED = true;

/** Clave de localStorage donde se guarda el progreso local (y la cola de sincronización) de los niveles 3-6. */
export const BURNED_STORAGE_KEY = 'rat_burned_levels_state_v2';
