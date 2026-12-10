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

### Frontend

```powershell
cd frontend
npm install
npm start
```

La aplicación se sirve en `http://localhost:4200` y consume la API en
`http://localhost:8000/api/v1`. Para otra dirección del backend, actualiza
`frontend/src/environments/environment.ts`. El inicio de sesión usa el correo
electrónico y la contraseña de la cuenta; también permite crear una cuenta y
mantiene la sesión con tokens JWT.

### PWA instalable

Ejecuta `npm run build` y publica el contenido de `frontend/dist/frontend/browser`
en un servidor HTTPS. En Android o escritorio, usa la opción **Instalar app**
del navegador; en iOS, abre **Compartir > Añadir a pantalla de inicio**. El modo
de desarrollo (`npm start`) no registra el service worker.

El service worker precarga la aplicación y sus iconos, y guarda los recursos
estáticos cuando se usan. No almacena respuestas privadas de la API ni tokens.
La interfaz puede abrirse sin conexión, pero el juego requiere acceso al backend
para cargar contenido, guardar intentos y evaluar voz. Las actividades no tienen
modo offline.

### Añadir contenido después

Las pantallas se organizan por funcionalidad bajo
`frontend/src/app/features/` y se cargan de forma diferida desde
`frontend/src/app/app.routes.ts`. Añade cada pantalla o tipo de actividad en su
propia carpeta/feature y conecta sus datos mediante servicios; así el contenido
no queda acoplado a la pantalla de acceso ni al componente raíz. Los recursos
estáticos nuevos se incorporan al build de la PWA automáticamente.

### Backend

```powershell
cd backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_level_one
python manage.py seed_default_shop
python manage.py runserver
```

Los comandos de semilla son idempotentes: cargan el contenido del nivel 1 y el
catálogo de personalización que usa el frontend, sin duplicar registros. Se
deben ejecutar después de las migraciones.

El Nivel 1 sigue este orden: búsqueda de objetos, sopa de letras, unir con
líneas y Speaking. Speaking requiere una recomendación para Lima y otra para
Cusco; ambas deben alcanzar al menos 50% de similitud textual. El Nivel 1
incluye diálogos de introducción para cada ciudad y solo se completa Speaking
cuando las dos recomendaciones quedan registradas.

Variables de entorno:

- `DJANGO_DEBUG` (`True` por defecto localmente; `False` en Railway)
- `DJANGO_SECRET_KEY` (obligatoria con `DJANGO_DEBUG=False`)
- `DJANGO_ALLOWED_HOSTS` (dominios permitidos, separados por comas; Railway también admite `RAILWAY_PUBLIC_DOMAIN`)
- `DATABASE_URL` (URL PostgreSQL de Supabase; tiene prioridad sobre `DB_ENGINE`)
- `DB_ENGINE=postgresql` y `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` (alternativa a `DATABASE_URL`)
- `DB_SSLMODE` (por defecto `require`)
- `CORS_ALLOWED_ORIGINS`
- `CSRF_TRUSTED_ORIGINS`
- `SECURE_SSL_REDIRECT` (activado por defecto fuera de desarrollo)
- `SUPABASE_URL`, `SUPABASE_BUCKET`, `SUPABASE_SERVICE_ROLE_KEY`
- `SPEECH_RECOGNITION_BACKEND` (`vosk` por defecto)
- `VOSK_MODEL_PATH`

### Desplegar el backend en Railway

No hace falta Docker para este backend. Crea un servicio desde el repositorio y
configura `backend` como directorio raíz. Railway detecta Python mediante
`requirements.txt`; configura estos comandos:

**Build:**

```sh
pip install -r requirements.txt && python scripts/download_vosk_model.py && python manage.py collectstatic --noinput
```

**Start:**

```sh
python manage.py migrate && gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 1 --timeout 120
```

En las variables del servicio configura `DJANGO_DEBUG=False`,
`DJANGO_SECRET_KEY` (un secreto aleatorio nuevo), `DJANGO_ALLOWED_HOSTS` (el
dominio público del servicio), `DATABASE_URL` (la URL PostgreSQL de Supabase),
`CORS_ALLOWED_ORIGINS` (el origen HTTPS del frontend) y
`CSRF_TRUSTED_ORIGINS`. No copies `backend/.env` al repositorio ni uses la clave
`service_role` en Angular. El servicio debe disponer de memoria suficiente para
Vosk: el modelo pequeño necesita alrededor de 300 MB durante la inferencia.

El build descarga el modelo Vosk pequeño oficial y verifica su SHA-256 antes de
extraerlo. `VOSK_MODEL_PATH` puede dejarse sin definir para usar la ruta por
defecto. WhiteNoise sirve los archivos estáticos de Django después de
`collectstatic`; no se necesita un volumen para la base de datos porque la
aplicación escribe directamente en PostgreSQL de Supabase.

Para exportar una base SQLite local, usa una sesión temporal de PowerShell
desde `backend`; cambia `DB_NAME` al nombre del archivo SQLite que quieras
exportar (por ejemplo, `db.sqlite3` o `postgres`):

```powershell
$env:DB_ENGINE = "sqlite"
$env:DB_NAME = "db.sqlite3"
Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
python manage.py dumpdata `
  --natural-foreign --natural-primary `
  --exclude contenttypes --exclude auth.permission --exclude sessions `
  --exclude admin.logentry `
  --indent 2 --output migration-data.json
```

Al cerrar esa sesión, vuelve a la configuración PostgreSQL de Supabase
(`DATABASE_URL` o las variables `DB_*` de `backend/.env`) y ejecuta:

```powershell
python manage.py migrate
python manage.py loaddata migration-data.json
```

Haz una copia de seguridad antes de importar. `loaddata` no fusiona registros
por correo ni por claves únicas: si Supabase ya tiene datos, resuelve primero
las colisiones y conserva las claves primarias que referencian el progreso.
Comprueba los datos y el inicio de sesión antes de abrir la aplicación.
Mantén `migration-data.json` y las URL fuera del control de versiones; el
archivo de exportación contiene datos de usuarios. En producción, configura la
conexión como secreto del servicio que ejecuta Django. La API sigue siendo
Django: no expongas la clave de base de datos ni la clave `service_role` al
frontend.

Con PostgreSQL se cierran las conexiones al terminar cada petición
(`CONN_MAX_AGE=0`) para no agotar los límites de los poolers como Supabase.

El origen `http://localhost:4200` ya está permitido por defecto para el frontend.
Si defines `CORS_ALLOWED_ORIGINS`, incluye allí el origen desde el que sirves Angular.

No se requiere Supabase ni PostgreSQL para el modo SQLite local. Vosk requiere un modelo local configurado; si no existe, la API devuelve `503` sin simular una evaluación fonética.

Los ejercicios orales pueden definir `frases_objetivo` como una lista de oraciones. La API compara su texto concatenado con la transcripción; si la lista está vacía, usa `enunciado` para mantener compatibilidad con ejercicios existentes. Actualmente `SPEECH_RECOGNITION_BACKEND` solo admite `vosk`; para agregar otro motor, implementa `SpeechRecognitionBackend`, regístralo en `VoiceService.backends` y selecciona su nombre mediante esa variable.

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
- `GET /api/v1/progress/attempts/`
- `GET /api/v1/progress/records/`
- `POST /api/v1/progress/levels/<nivel_id>/start/`
- `POST /api/v1/progress/attempts/submit/`
- `POST /api/v1/progress/levels/<nivel_id>/finalize/`
- `POST /api/v1/progress/levels/<nivel_id>/reset/` (reinicia el nivel actual y conserva sus intentos anteriores)
- `GET /api/v1/progress/resets/` (historial de reinicios y avance previo)
- `POST /api/v1/speech/evaluate/`
- `GET /api/v1/sync/levels/<nivel_id>/package/`
- `POST /api/v1/sync/attempts/`
- `GET /api/v1/avatars/me/`
- `POST /api/v1/avatars/me/` (crea el avatar del usuario; idempotente)
- `GET /api/v1/avatars/shop/` (tiendas y elementos estéticos con sus precios)
- `POST /api/v1/avatars/shop/elements/<elemento_id>/purchase/` (compra con soles)
- `POST /api/v1/avatars/elements/` (alias compatible para comprar indicando `elemento_id`)
- `PUT/PATCH /api/v1/avatars/elements/<avatar_elemento_id>/` (solo modifica elementos del usuario autenticado)

Cada ejercicio otorga por defecto 10 soles al completarse correctamente por primera vez; se puede ajustar `recompensa_soles` al configurar el ejercicio. Los intentos incorrectos quedan registrados, devuelven retroalimentación y no dan soles. El saldo está en el avatar y la recompensa se registra una sola vez por jugador y ejercicio, incluso si se reintenta o se reinicia un nivel.
- `GET /api/v1/avatars/badges/`
- `GET /api/v1/analytics/dashboard/`

Las configuraciones de `sopa_letras`, `unir_lineas` y `busqueda_objetos` se envían dentro del ejercicio. Si se omite una configuración o su colección en un `PATCH`, se conserva sin cambios. Si se incluye una colección especializada, esta se reemplaza por los elementos enviados; los UUID existentes actualizan elementos y los elementos omitidos se eliminan. `opciones` y `audios` conservan el comportamiento compatible de agregar/actualizar por UUID sin borrar los omitidos.

Las respuestas normales para jugadores y el paquete offline omiten las respuestas correctas. Para validación local, el endpoint `/api/v1/sync/levels/<nivel_id>/validation/` entrega claves para selección (`opciones_correctas`), texto alternativo (`respuestas_aceptadas`, normalizadas con `trim` y comparación sin distinguir mayúsculas), sopa de letras, unir y búsqueda de objetos. Los ejercicios orales no se validan offline.

El envío de `POST /api/v1/progress/attempts/submit/` varía por tipo: selección usa `opcion_seleccionada`; texto usa `respuesta_texto`; sopa usa `palabras_encontradas` con el UUID y coordenadas inicial/final; unir usa `respuestas_union` con el UUID del enunciado y las tres asociaciones; búsqueda usa `objetos_encontrados` con el UUID del objeto y la posición normalizada `x`/`y`. Los ejercicios orales se evalúan en `/api/v1/speech/evaluate/`. Se deben realizar en orden: un intento incorrecto devuelve `completado: false` y `retroalimentaciones`, permite repetir ese mismo ejercicio y no permite enviar el siguiente hasta resolverlo correctamente. El nivel solo se finaliza cuando todos sus ejercicios tienen un intento correcto; el backend no fija el número en cuatro, sino que valida todos los ejercicios configurados.

También se pueden volver a enviar ejercicios ya completados mientras el nivel siga en progreso; esos intentos quedan en el historial, pero no duplican la recompensa en soles. Finalizar de nuevo un nivel ya completado devuelve su registro existente sin cobrar otra recompensa.

El frontend envía las respuestas de las cuatro actividades actuales, convierte
la grabación de voz a WAV mono para Vosk y solicita la finalización del nivel al
backend. El progreso, las notas, los soles y los elementos comprados/equipados se
sincronizan con el servidor. La posición del jugador, XP, género, colores libres
y preferencias siguen siendo locales porque no tienen endpoints equivalentes.

El reinicio se realiza en el backend para mantener consistentes los intentos y el desbloqueo de niveles. Reinicia el nivel indicado si está disponible, en progreso o completado: conserva intentos y registros anteriores, guarda cuántos ejercicios estaban completados y reinicia el contador del ciclo actual. No modifica la cuenta, los soles, las insignias ni los elementos del jugador.
