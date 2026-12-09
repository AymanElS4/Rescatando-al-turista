# Nivel 2 y guía para implementar el próximo nivel

## Qué está implementado en el Nivel 2

- Se desbloquea al completar el Nivel 1 y se inicia desde el mapa lineal.
- La escena de recepción permite mover al guía y acercarse al turista para iniciar el flujo; también funciona con los controles táctiles.
- El contenido y los intentos de los ejercicios proceden del backend. El seed del Nivel 2 define ocho ejercicios: búsqueda del pasaporte, unión de viajeros, sopa de letras y ejercicios orales.
- El flujo jugable actual conecta solo las tres primeras actividades, en este orden: pasaporte → unir viajeros → sopa de letras. Al terminar la sopa, vuelve a la escena del nivel. Speaking permanece sin conectar.
- La búsqueda del pasaporte usa coordenadas normalizadas para que la ubicación de los objetos no dependa de la resolución de pantalla.
- Se reutilizan los botones del HUD del Nivel 1: volver al mapa, abrir el menú de actividades y pausar. El menú permite reanudar actividades según sus prerrequisitos y reiniciar solo el progreso del Nivel 2.
- Los diálogos del Nivel 2 reutilizan el componente visual del Nivel 1 y mantienen la reproducción de audio, el avance de diálogo y la opción de omitir cuando corresponde.
- Las imágenes comunes del HUD se centralizan en `frontend/src/app/utils/assets.constants.ts`. La pantalla de carga prepara los recursos de la escena destino, y se conservan las texturas ya cargadas al volver al selector.
- El detalle del Nivel 2 se cachea durante la sesión y las solicitudes simultáneas comparten la misma carga. El inicio no vuelve a enviar la petición de progreso si el nivel ya está en curso o completado.

Archivos de referencia:

- Escena y controles: `frontend/src/app/game/scenes/level-two.scene.ts`
- Secuencia actual: `frontend/src/app/activities/level-two/level-two-sequence.component.ts`
- Acceso y selector de niveles: `frontend/src/app/game/scenes/level-select.scene.ts`
- Datos, intentos y prerrequisitos: `frontend/src/app/services/game-api.service.ts`
- Seed del contenido: `backend/apps/content/management/commands/seed_level_two.py`
- Diálogos: `frontend/src/app/features/game/dialogues/level-two-dialogues.ts`

## Recomendación para el próximo nivel

El orden de actividades debe provenir del campo `orden` de cada ejercicio del backend. No se debe asumir que la sopa de letras va siempre antes o después de unir con líneas. Para el próximo nivel, por ejemplo, ambas secuencias deben funcionar sin cambiar la lógica del frontend:

1. búsqueda de objetos → unir con líneas → sopa de letras
2. búsqueda de objetos → sopa de letras → unir con líneas

### Backend

1. Crear el contenido del nuevo nivel con el comando seed correspondiente y asignar un `orden` explícito a cada ejercicio según el guion.
2. Mantener el `tipo` como la definición de cómo se responde y usar `orden` como única fuente para decidir la secuencia.
3. Marcar como obligatorios solo los ejercicios que deban bloquear el avance. Verificar que sus estructuras de respuesta coincidan con el serializador de intentos para cada tipo.
4. Añadir o actualizar pruebas para el contenido, sus órdenes y el envío de intentos. No reutilizar IDs de ejercicios entre niveles.

### Frontend

1. Cargar el detalle del nivel y construir una lista con sus ejercicios obligatorios, ordenada por `orden`.
2. Hacer que la secuencia avance al siguiente ejercicio de esa lista después de una respuesta completada, en lugar de encadenar componentes con transiciones fijas como `passport → travelers → word_search`.
3. Seleccionar el componente de actividad por `tipo` (`BUSCAR_OBJETOS`, `UNIR_CON_LINEAS`, `SOPA_DE_LETRAS`, etc.), pero identificar la instancia por `ejercicio_id`. Esto permite que un nivel incluya más de un ejercicio del mismo tipo.
4. Cambiar el punto de inicio del menú para que seleccione un `ejercicio_id`; permitir esa selección solo cuando los ejercicios obligatorios anteriores estén completados en la ejecución actual.
5. Reutilizar el HUD, los controles táctiles, los diálogos compartidos y el manejo de errores ya usados en los niveles anteriores. Mantener el nivel activo al reiniciar o volver al mapa.
6. No conectar tipos de actividad —por ejemplo, speaking— antes de confirmar que forman parte del alcance del guion.

### Pruebas que conviene añadir

- Probar las dos secuencias indicadas arriba, verificando el orden visible y el siguiente ejercicio tras completar cada actividad.
- Confirmar que el menú bloquea un ejercicio cuando falta un prerrequisito y lo habilita después de completar ese intento.
- Verificar que reiniciar el nivel ignora intentos anteriores a la fecha de reinicio.
- Probar cierre de actividad, retorno al mapa, pausa y controles táctiles.
- Comprobar la búsqueda de objetos en distintas relaciones de aspecto y tamaños de pantalla.

## Validación reciente

La compilación del frontend y la suite de pruebas se ejecutaron después de integrar el HUD y las secuencias del Nivel 2. Al implementar el siguiente nivel, repetir `npm run build` y `npm test -- --watch=false` desde `frontend`.
