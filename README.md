# Rescatando al turista

Proyecto académico PAO II 2026.

## Backend

El backend usa Django 5.2, Django REST Framework y JWT. La entidad principal de agrupación educativa es `Nivel`.

Aplicaciones:

- `accounts`: usuario/jugador, registro y autenticación.
- `content`: `Nivel`, `Ejercicio`, `Opcion` y `AudioMaterial`.
- `progress`: progreso, registros y intentos, incluidos sus subtipos.
- `avatars`: avatar, elementos seleccionados e insignias.
- `speech`: transcripción Vosk y comparación textual. Los modelos orales permanecen en `progress`.
- `sync`: paquetes offline e intentos idempotentes.
- `analytics`: estadísticas derivadas.

`ProgresoNivel` usa una clave primaria UUID y una restricción única sobre (`jugador`, `nivel`) para evitar registros duplicados sin usar una clave compuesta. `AvatarElemento` representa los elementos comprados por cada avatar y evita duplicados con una restricción única sobre (`avatar`, `elemento_id`). `Tienda` agrupa el catálogo estético; cada `Elemento` tiene un precio en soles.

## Configuración

```powershell
cd backend
python -m pip install django djangorestframework djangorestframework-simplejwt django-cors-headers
python manage.py migrate
python manage.py runserver
```

Variables opcionales:

- `DJANGO_SECRET_KEY`
- `DB_ENGINE=postgresql` y `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`
- `CORS_ALLOWED_ORIGINS`
- `SUPABASE_URL`, `SUPABASE_BUCKET`, `SUPABASE_SERVICE_ROLE_KEY`
- `VOSK_MODEL_PATH`

No se requiere Supabase ni PostgreSQL para el modo SQLite local. Vosk requiere un modelo local configurado; si no existe, la API devuelve `503` sin simular una evaluación fonética.

## Pruebas

Desde `backend`, ejecuta `python manage.py test`. La prueba de voz procesa el archivo `backend/record_out.wav` con el modelo Vosk configurado en `VOSK_MODEL_PATH`.

## Endpoints principales

- `POST /api/v1/accounts/register/`
- `POST /api/v1/accounts/login/`
- `POST /api/v1/accounts/token/refresh/`
- `GET /api/v1/accounts/profile/`
- `GET /api/v1/content/levels/`
- `POST /api/v1/content/levels/` (solo staff)
- `GET /api/v1/content/levels/<nivel_id>/`
- `PUT/PATCH /api/v1/content/levels/<nivel_id>/` (solo staff)
- `GET /api/v1/content/exercises/`
- `POST /api/v1/content/exercises/` (solo staff; acepta configuración anidada de sopa, unir y búsqueda, además de `opciones` y `audios`)
- `GET /api/v1/content/exercises/<ejercicio_id>/` (jugadores reciben datos sin coordenadas/soluciones; staff recibe la configuración completa)
- `PUT/PATCH /api/v1/content/exercises/<ejercicio_id>/` (solo staff; no editable tras registrar intentos)
- `DELETE /api/v1/content/exercises/<ejercicio_id>/` (solo staff; responde `409` si hay intentos)
- `GET /api/v1/sync/levels/<nivel_id>/validation/` (paquete explícito de claves para validación offline; no se incluye en el paquete normal)
- `GET /api/v1/progress/levels/`
- `POST /api/v1/progress/levels/<nivel_id>/start/`
- `POST /api/v1/progress/attempts/submit/`
- `POST /api/v1/progress/levels/<nivel_id>/finalize/`
- `POST /api/v1/speech/evaluate/`
- `GET /api/v1/sync/levels/<nivel_id>/package/`
- `POST /api/v1/sync/attempts/`
- `GET /api/v1/avatars/me/`
- `POST /api/v1/avatars/me/` (crea el avatar del usuario; idempotente)
- `GET /api/v1/avatars/shop/` (tiendas y elementos estéticos con sus precios)
- `POST /api/v1/avatars/shop/elements/<elemento_id>/purchase/` (compra con soles)
- `POST /api/v1/avatars/elements/` (alias compatible para comprar indicando `elemento_id`)
- `PUT/PATCH /api/v1/avatars/elements/<avatar_elemento_id>/` (solo modifica elementos del usuario autenticado)

Cada ejercicio otorga por defecto 10 soles al completarse por primera vez; se puede ajustar `recompensa_soles` al configurar el ejercicio. El saldo está en el avatar y la recompensa se registra una sola vez por jugador y ejercicio, incluso si se reintenta.
- `GET /api/v1/avatars/badges/`
- `GET /api/v1/analytics/dashboard/`

Las configuraciones de `sopa_letras`, `unir_lineas` y `busqueda_objetos` se envían dentro del ejercicio. Si se omite una configuración o su colección en un `PATCH`, se conserva sin cambios. Si se incluye una colección especializada, esta se reemplaza por los elementos enviados; los UUID existentes actualizan elementos y los elementos omitidos se eliminan. `opciones` y `audios` conservan el comportamiento compatible de agregar/actualizar por UUID sin borrar los omitidos.

Las respuestas normales para jugadores y el paquete offline omiten las coordenadas solución de la sopa y búsqueda, así como las asociaciones correctas de unir. Para validación local, el cliente descarga por separado el endpoint `/api/v1/sync/levels/<nivel_id>/validation/`.
