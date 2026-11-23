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

`ProgresoNivel` usa una clave primaria UUID y una restricción única sobre (`jugador`, `nivel`) para evitar registros duplicados sin usar una clave compuesta. `AvatarElemento` usa una clave UUID sustituta y una restricción única sobre (`avatar`, `elemento_id`) porque el diagrama no contiene una entidad independiente `Elemento`.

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
- `POST /api/v1/content/exercises/` (solo staff; acepta `opciones` y `audios` anidados)
- `PUT/PATCH /api/v1/content/exercises/<ejercicio_id>/` (solo staff; no editable tras registrar intentos; `opciones` y `audios` se agregan/actualizan por ID sin borrar los omitidos)
- `GET /api/v1/progress/levels/`
- `POST /api/v1/progress/levels/<nivel_id>/start/`
- `POST /api/v1/progress/attempts/submit/`
- `POST /api/v1/progress/levels/<nivel_id>/finalize/`
- `POST /api/v1/speech/evaluate/`
- `GET /api/v1/sync/levels/<nivel_id>/package/`
- `POST /api/v1/sync/attempts/`
- `GET /api/v1/avatars/me/`
- `POST /api/v1/avatars/me/` (crea el avatar del usuario; idempotente)
- `POST /api/v1/avatars/elements/`
- `PUT/PATCH /api/v1/avatars/elements/<avatar_elemento_id>/` (solo modifica elementos del usuario autenticado)
- `GET /api/v1/avatars/badges/`
- `GET /api/v1/analytics/dashboard/`
