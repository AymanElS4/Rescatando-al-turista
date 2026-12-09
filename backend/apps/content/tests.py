import importlib
import uuid
from decimal import Decimal
from io import StringIO
from types import SimpleNamespace

from django.apps import apps as django_apps
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.db import IntegrityError, connection
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.progress.models import Intento

from .activity_serializers import EjercicioActivityAdminSerializer
from .models import (
    AudioMaterial,
    BusquedaObjetos,
    Ejercicio,
    ElementoUnion,
    EnunciadoUnion,
    Nivel,
    ObjetoBuscable,
    Opcion,
    PalabraSopaDeLetras,
    SopaDeLetras,
    SolucionEnunciadoUnion,
    UnirConLineas,
)


class NivelModelTests(TestCase):
    def test_numero_nivel_es_unico(self):
        Nivel.objects.create(numero=1, titulo="Primer nivel")
        with self.assertRaises(IntegrityError):
            Nivel.objects.create(numero=1, titulo="Nivel duplicado")

    def test_ejercicio_pertenece_directamente_a_nivel(self):
        nivel = Nivel.objects.create(numero=1, titulo="Primer nivel")
        ejercicio = Ejercicio.objects.create(
            nivel=nivel,
            tipo=Ejercicio.Tipo.SELECCION,
            orden=1,
            enunciado="¿Cuál es la respuesta?",
        )
        Opcion.objects.create(ejercicio=ejercicio, texto="Sí", es_correcta=True)
        self.assertEqual(ejercicio.nivel, nivel)
        self.assertTrue(ejercicio.opciones.filter(es_correcta=True).exists())


class SeedLevelOneCommandTests(TestCase):
    def test_seed_normalizes_required_activities_and_existing_word_search(self):
        level = Nivel.objects.create(
            numero=1,
            titulo="Aeropuerto Jorge Chávez",
            descripcion="Ayuda al turista durante su llegada al Perú.",
        )
        stale_exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.SELECCION,
            orden=30,
            enunciado="Actividad antigua",
            obligatorio=True,
        )
        word_search = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.SOPA_DE_LETRAS,
            orden=2,
            enunciado="Sopa anterior",
        )
        soup = SopaDeLetras.objects.create(
            ejercicio=word_search,
            filas=1,
            columnas=3,
            matriz=[list("OLD")],
        )
        PalabraSopaDeLetras.objects.create(
            sopa=soup,
            palabra="OLD",
            traduccion="Antiguo",
            pista="Dato anterior",
            recurso_visual="",
            orden=1,
            fila_inicio=0,
            columna_inicio=0,
            fila_fin=0,
            columna_fin=2,
        )
        PalabraSopaDeLetras.objects.create(
            sopa=soup,
            palabra="EXTRA",
            traduccion="Extra",
            pista="Palabra obsoleta",
            recurso_visual="",
            orden=9,
            fila_inicio=0,
            columna_inicio=0,
            fila_fin=0,
            columna_fin=2,
        )

        call_command("seed_level_one", stdout=StringIO())

        required_oral_exercises = list(
            Ejercicio.objects.filter(
                nivel=level,
                tipo=Ejercicio.Tipo.ORAL,
                obligatorio=True,
            ).order_by("orden")
        )
        self.assertEqual(
            [exercise.enunciado for exercise in required_oral_exercises],
            [
                "I recommend you to wear a tanktop.",
                "You should wear a warm jumper.",
            ],
        )
        self.assertFalse(
            Ejercicio.objects.get(pk=stale_exercise.pk).obligatorio
        )
        self.assertEqual(
            Ejercicio.objects.filter(nivel=level, obligatorio=True).count(),
            5,
        )
        self.assertEqual(
            set(
                Ejercicio.objects.filter(nivel=level, obligatorio=True)
                .values_list("tipo", flat=True)
            ),
            {
                Ejercicio.Tipo.BUSCAR_OBJETOS,
                Ejercicio.Tipo.SOPA_DE_LETRAS,
                Ejercicio.Tipo.UNIR_CON_LINEAS,
                Ejercicio.Tipo.ORAL,
            },
        )
        soup.refresh_from_db()
        self.assertEqual((soup.filas, soup.columnas), (9, 9))
        self.assertEqual(soup.matriz[0], list("SUNSCREEN"))
        self.assertEqual(
            list(soup.palabras.values_list("palabra", flat=True)),
            ["SUNSCREEN", "WEATHER", "LIMA", "SUNNY"],
        )
        self.assertEqual(
            list(soup.palabras.values_list(
                "fila_inicio", "columna_inicio", "fila_fin", "columna_fin"
            )),
            [(0, 0, 0, 8), (2, 0, 2, 6), (5, 1, 5, 4), (7, 1, 7, 5)],
        )

        call_command("seed_level_one", stdout=StringIO())
        self.assertEqual(
            Ejercicio.objects.filter(
                nivel=level,
                tipo=Ejercicio.Tipo.ORAL,
                obligatorio=True,
            ).count(),
            2,
        )


class LevelOneNormalizationMigrationTests(TestCase):
    def test_migration_removes_stale_required_exercises_and_word_search_content(self):
        level = Nivel.objects.create(numero=1, titulo="Aeropuerto")
        oral_phrases = {
            5: "I recommend you to wear a tanktop.",
            6: "You should wear a warm jumper.",
        }
        for order, exercise_type in enumerate(
            (
                Ejercicio.Tipo.BUSCAR_OBJETOS,
                Ejercicio.Tipo.SOPA_DE_LETRAS,
                Ejercicio.Tipo.UNIR_CON_LINEAS,
                Ejercicio.Tipo.SELECCION,
                Ejercicio.Tipo.ORAL,
                Ejercicio.Tipo.ORAL,
            ),
            start=1,
        ):
            phrase = oral_phrases.get(order)
            Ejercicio.objects.create(
                nivel=level,
                tipo=exercise_type,
                orden=order,
                enunciado=phrase or f"Actividad {order}",
                frases_objetivo=[phrase] if phrase else [],
                obligatorio=True,
            )
        soup_exercise = Ejercicio.objects.get(
            nivel=level,
            tipo=Ejercicio.Tipo.SOPA_DE_LETRAS,
        )
        soup = SopaDeLetras.objects.create(
            ejercicio=soup_exercise,
            filas=1,
            columnas=3,
            matriz=[list("OLD")],
        )
        PalabraSopaDeLetras.objects.create(
            sopa=soup,
            palabra="OLD",
            traduccion="Antiguo",
            pista="Dato anterior",
            recurso_visual="",
            orden=1,
            fila_inicio=0,
            columna_inicio=0,
            fila_fin=0,
            columna_fin=2,
        )
        PalabraSopaDeLetras.objects.create(
            sopa=soup,
            palabra="EXTRA",
            traduccion="Extra",
            pista="Dato obsoleto",
            recurso_visual="",
            orden=9,
            fila_inicio=0,
            columna_inicio=0,
            fila_fin=0,
            columna_fin=2,
        )

        migration = importlib.import_module(
            "apps.content.migrations.0008_normalize_level_one_exercises"
        )
        migration.forwards(
            django_apps,
            SimpleNamespace(connection=connection),
        )

        self.assertEqual(
            Ejercicio.objects.filter(nivel=level, obligatorio=True).count(),
            5,
        )
        self.assertFalse(
            Ejercicio.objects.get(nivel=level, tipo=Ejercicio.Tipo.SELECCION).obligatorio
        )
        soup.refresh_from_db()
        self.assertEqual((soup.filas, soup.columnas), (9, 9))
        self.assertEqual(
            list(soup.palabras.values_list("palabra", flat=True)),
            ["SUNSCREEN", "WEATHER", "LIMA", "SUNNY"],
        )

    def test_activity_order_migration_places_word_search_before_matching(self):
        level = Nivel.objects.create(numero=1, titulo="Aeropuerto")
        activities = [
            (1, Ejercicio.Tipo.BUSCAR_OBJETOS, "Busca la mochila."),
            (2, Ejercicio.Tipo.UNIR_CON_LINEAS, "Relaciona a cada familiar."),
            (3, Ejercicio.Tipo.SOPA_DE_LETRAS, "Busca las palabras."),
            (4, Ejercicio.Tipo.ORAL, "I recommend you to wear a tanktop."),
            (5, Ejercicio.Tipo.ORAL, "You should wear a warm jumper."),
            (6, Ejercicio.Tipo.SELECCION, "Actividad anterior."),
        ]
        created = [
            Ejercicio.objects.create(
                nivel=level,
                orden=order,
                tipo=exercise_type,
                enunciado=prompt,
                frases_objetivo=[prompt] if exercise_type == Ejercicio.Tipo.ORAL else [],
            )
            for order, exercise_type, prompt in activities
        ]

        migration = importlib.import_module(
            "apps.content.migrations.0009_order_level_one_activities"
        )
        migration.forwards(
            django_apps,
            SimpleNamespace(connection=connection),
        )

        self.assertEqual(
            list(
                Ejercicio.objects.filter(nivel=level)
                .order_by("orden")
                .values_list("tipo", flat=True)
            ),
            [
                Ejercicio.Tipo.BUSCAR_OBJETOS,
                Ejercicio.Tipo.SOPA_DE_LETRAS,
                Ejercicio.Tipo.UNIR_CON_LINEAS,
                Ejercicio.Tipo.ORAL,
                Ejercicio.Tipo.ORAL,
                Ejercicio.Tipo.SELECCION,
            ],
        )
        self.assertEqual(created[1].enunciado, "Relaciona a cada familiar.")


class ContentManagementAPITests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.admin = user_model.objects.create_user(
            email="admin@example.com",
            password="secure-password-123",
            nombre="Admin",
            is_staff=True,
        )
        self.client = APIClient()
        self.authenticate(self.client, self.admin, "secure-password-123")

    def authenticate(self, client, user, password):
        response = client.post(
            reverse("token_obtain_pair"),
            {"email": user.email, "password": password},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")

    def test_staff_can_create_and_update_level(self):
        response = self.client.post(
            reverse("level-list"),
            {"numero": 1, "titulo": "Nivel inicial", "descripcion": "Descripción"},
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        nivel_id = response.data["nivel_id"]
        update_response = self.client.patch(
            reverse("level-detail", kwargs={"nivel_id": nivel_id}),
            {"titulo": "Nivel actualizado"},
            format="json",
        )

        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(update_response.data["titulo"], "Nivel actualizado")

    def test_staff_can_create_exercise_with_options(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")

        response = self.client.post(
            reverse("exercise-list"),
            {
                "nivel": str(level.nivel_id),
                "tipo": Ejercicio.Tipo.SELECCION,
                "orden": 1,
                "enunciado": "¿Cuál es correcta?",
                "opciones": [
                    {"texto": "Correcta", "es_correcta": True},
                    {"texto": "Incorrecta", "es_correcta": False},
                ],
                "audios": [
                    {
                        "ruta_recurso": "audio/pregunta.mp3",
                        "formato": "mp3",
                        "duracion_segundos": "1.25",
                        "idioma": "es",
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        exercise = Ejercicio.objects.get(ejercicio_id=response.data["ejercicio_id"])
        self.assertEqual(exercise.opciones.count(), 2)
        self.assertEqual(exercise.audios.count(), 1)

    def test_staff_can_create_oral_exercise_with_target_phrases(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel oral")
        target_phrases = ["Good morning.", "How are you?"]

        response = self.client.post(
            reverse("exercise-list"),
            {
                "nivel": str(level.nivel_id),
                "tipo": Ejercicio.Tipo.ORAL,
                "orden": 1,
                "enunciado": "Di estas oraciones en voz alta.",
                "frases_objetivo": target_phrases,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)
        exercise = Ejercicio.objects.get(ejercicio_id=response.data["ejercicio_id"])
        self.assertEqual(exercise.frases_objetivo, target_phrases)
        self.assertEqual(response.data["frases_objetivo"], target_phrases)

    def test_staff_can_update_exercise_and_upsert_nested_items(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.SELECCION,
            orden=1,
            enunciado="Pregunta original",
        )
        option = Opcion.objects.create(
            ejercicio=exercise,
            texto="Respuesta original",
            es_correcta=True,
        )
        audio = AudioMaterial.objects.create(
            ejercicio=exercise,
            ruta_recurso="audio/original.mp3",
            formato="mp3",
            duracion_segundos="1.25",
            idioma="es",
        )

        response = self.client.patch(
            reverse("exercise-detail", kwargs={"ejercicio_id": exercise.ejercicio_id}),
            {
                "enunciado": "Pregunta actualizada",
                "frases_objetivo": ["Updated target phrase."],
                "opciones": [
                    {"opcion_id": str(option.opcion_id), "texto": "Respuesta actualizada"},
                    {"texto": "Nueva respuesta"},
                ],
                "audios": [
                    {
                        "audio_id": str(audio.audio_id),
                        "ruta_recurso": "audio/actualizado.mp3",
                    },
                    {
                        "ruta_recurso": "audio/nuevo.mp3",
                        "formato": "mp3",
                        "duracion_segundos": "2.50",
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        exercise.refresh_from_db()
        self.assertEqual(exercise.enunciado, "Pregunta actualizada")
        self.assertEqual(exercise.frases_objetivo, ["Updated target phrase."])
        self.assertEqual(exercise.opciones.count(), 2)
        option.refresh_from_db()
        self.assertEqual(option.texto, "Respuesta actualizada")
        self.assertEqual(exercise.audios.count(), 2)
        audio.refresh_from_db()
        self.assertEqual(audio.ruta_recurso, "audio/actualizado.mp3")

    def test_exercise_with_attempts_cannot_be_updated(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.SELECCION,
            orden=1,
            enunciado="Pregunta original",
        )
        Intento.objects.create(
            jugador=self.admin,
            ejercicio=exercise,
            tipo_intento=exercise.tipo,
        )

        response = self.client.patch(
            reverse("exercise-detail", kwargs={"ejercicio_id": exercise.ejercicio_id}),
            {"enunciado": "Pregunta actualizada"},
            format="json",
        )

        self.assertEqual(response.status_code, 409)
        exercise.refresh_from_db()
        self.assertEqual(exercise.enunciado, "Pregunta original")

    def test_non_staff_cannot_create_level(self):
        user = get_user_model().objects.create_user(
            email="player@example.com",
            password="secure-password-123",
            nombre="Jugador",
        )
        self.authenticate(self.client, user, "secure-password-123")

        response = self.client.post(
            reverse("level-list"),
            {"numero": 1, "titulo": "Nivel inicial"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def sopa_payload(self, level, order=1):
        return {
            "nivel": str(level.nivel_id),
            "tipo": Ejercicio.Tipo.SOPA_DE_LETRAS,
            "orden": order,
            "enunciado": "Encuentra la palabra.",
            "sopa_letras": {
                "filas": 2,
                "columnas": 4,
                "matriz": [["G", "A", "T", "O"], ["X", "X", "X", "X"]],
                "palabras": [{
                    "palabra": "GATO",
                    "traduccion": "cat",
                    "pista": "Animal doméstico",
                    "recurso_visual": "images/gato.png",
                    "orden": 1,
                    "fila_inicio": 0,
                    "columna_inicio": 0,
                    "fila_fin": 0,
                    "columna_fin": 3,
                }],
            },
        }

    def test_sopa_create_returns_admin_solution_but_player_response_hides_coordinates(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        response = self.client.post(reverse("exercise-list"), self.sopa_payload(level), format="json")

        self.assertEqual(response.status_code, 201, response.data)
        exercise_id = response.data["ejercicio_id"]
        word = response.data["sopa_letras"]["palabras"][0]
        self.assertEqual(word["columna_fin"], 3)
        self.assertEqual(SopaDeLetras.objects.get(ejercicio_id=exercise_id).palabras.count(), 1)

        player = get_user_model().objects.create_user(
            email="sopa-player@example.com",
            password="secure-password-123",
            nombre="Jugador",
        )
        player_client = APIClient()
        player_client.force_authenticate(player)
        player_response = player_client.get(
            reverse("exercise-detail", kwargs={"ejercicio_id": exercise_id})
        )
        self.assertEqual(player_response.status_code, 200)
        player_word = player_response.data["sopa_letras"]["palabras"][0]
        self.assertNotIn("fila_inicio", player_word)
        self.assertNotIn("columna_fin", player_word)

    def test_sopa_rejects_coordinates_that_do_not_spell_the_word(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        payload = self.sopa_payload(level)
        payload["sopa_letras"]["palabras"][0]["columna_fin"] = 2

        response = self.client.post(reverse("exercise-list"), payload, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertFalse(Ejercicio.objects.exists())

    def test_patch_sopa_preserves_omitted_words_and_updates_existing_word(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        created = self.client.post(reverse("exercise-list"), self.sopa_payload(level), format="json")
        exercise_id = created.data["ejercicio_id"]
        word_id = created.data["sopa_letras"]["palabras"][0]["palabra_id"]

        response = self.client.patch(
            reverse("exercise-detail", kwargs={"ejercicio_id": exercise_id}),
            {
                "sopa_letras": {
                    "palabras": [{"palabra_id": word_id, "pista": "Pista actualizada"}],
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        exercise = Ejercicio.objects.get(ejercicio_id=exercise_id)
        self.assertEqual(exercise.sopa_letras.palabras.count(), 1)
        self.assertEqual(exercise.sopa_letras.palabras.get().pista, "Pista actualizada")

    def test_nested_uuid_from_another_activity_is_rejected(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        first_response = self.client.post(reverse("exercise-list"), self.sopa_payload(level, 1), format="json")
        second_response = self.client.post(reverse("exercise-list"), self.sopa_payload(level, 2), format="json")
        first_id = first_response.data["ejercicio_id"]
        foreign_word_id = second_response.data["sopa_letras"]["palabras"][0]["palabra_id"]

        response = self.client.patch(
            reverse("exercise-detail", kwargs={"ejercicio_id": first_id}),
            {"sopa_letras": {"palabras": [{"palabra_id": foreign_word_id, "pista": "Inyección"}]}},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        word = PalabraSopaDeLetras.objects.get(sopa__ejercicio_id=first_id)
        self.assertNotEqual(word.pista, "Inyección")

    def test_unir_create_requires_correct_categories_and_player_does_not_receive_solutions(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        character_id, occupation_id, place_id = uuid.uuid4(), uuid.uuid4(), uuid.uuid4()
        response = self.client.post(
            reverse("exercise-list"),
            {
                "nivel": str(level.nivel_id),
                "tipo": Ejercicio.Tipo.UNIR_CON_LINEAS,
                "orden": 1,
                "enunciado": "Relaciona la oración.",
                "unir_lineas": {
                    "mezclar_elementos": True,
                    "elementos": [
                        {"elemento_id": str(character_id), "categoria": "PERSONAJE", "contenido": "Ana", "orden": 1},
                        {"elemento_id": str(occupation_id), "categoria": "OCUPACION", "contenido": "Médica", "orden": 1},
                        {"elemento_id": str(place_id), "categoria": "LUGAR", "contenido": "Hospital", "orden": 1},
                    ],
                    "enunciados": [{
                        "texto": "Ana trabaja en un hospital.",
                        "orden": 1,
                        "solucion": {
                            "personaje": str(character_id),
                            "ocupacion": str(occupation_id),
                            "lugar": str(place_id),
                        },
                    }],
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(len(response.data["unir_lineas"]["enunciados"][0]["solucion"]), 4)
        sentence = response.data["unir_lineas"]["enunciados"][0]
        elements = {
            element["categoria"]: element
            for element in response.data["unir_lineas"]["elementos"]
        }
        updated_character_id = str(uuid.uuid4())
        updated = self.client.patch(
            reverse("exercise-detail", kwargs={"ejercicio_id": response.data["ejercicio_id"]}),
            {
                "unir_lineas": {
                    "elementos": [
                        {
                            "elemento_id": updated_character_id,
                            "categoria": "PERSONAJE",
                            "contenido": "Ana María",
                            "orden": 1,
                        },
                        {
                            "elemento_id": elements["OCUPACION"]["elemento_id"],
                            "contenido": "Doctora",
                        },
                        {
                            "elemento_id": elements["LUGAR"]["elemento_id"],
                            "contenido": "Clínica",
                        },
                    ],
                    "enunciados": [{
                        "enunciado_union_id": sentence["enunciado_union_id"],
                        "texto": "Ana María trabaja en una clínica.",
                        "solucion": {
                            "personaje": updated_character_id,
                            "ocupacion": elements["OCUPACION"]["elemento_id"],
                            "lugar": elements["LUGAR"]["elemento_id"],
                        },
                    }],
                },
            },
            format="json",
        )
        self.assertEqual(updated.status_code, 200, updated.data)
        solution = SolucionEnunciadoUnion.objects.get(enunciado__ejercicio_union__ejercicio_id=response.data["ejercicio_id"])
        self.assertEqual(str(solution.personaje_id), updated_character_id)
        self.assertEqual(
            ElementoUnion.objects.filter(ejercicio_union__ejercicio_id=response.data["ejercicio_id"]).count(),
            3,
        )

        player = get_user_model().objects.create_user(
            email="unir-player@example.com",
            password="secure-password-123",
            nombre="Jugador",
        )
        player_client = APIClient()
        player_client.force_authenticate(player)
        player_response = player_client.get(
            reverse("exercise-detail", kwargs={"ejercicio_id": response.data["ejercicio_id"]})
        )
        sentence = player_response.data["unir_lineas"]["enunciados"][0]
        self.assertNotIn("solucion", sentence)

    def test_unir_rejects_solution_element_with_wrong_category(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        character_id, occupation_id, place_id = uuid.uuid4(), uuid.uuid4(), uuid.uuid4()
        payload = {
            "nivel": str(level.nivel_id),
            "tipo": Ejercicio.Tipo.UNIR_CON_LINEAS,
            "orden": 1,
            "enunciado": "Relaciona la oración.",
            "unir_lineas": {
                "mezclar_elementos": True,
                "elementos": [
                    {"elemento_id": str(character_id), "categoria": "PERSONAJE", "contenido": "Ana", "orden": 1},
                    {"elemento_id": str(occupation_id), "categoria": "OCUPACION", "contenido": "Médica", "orden": 1},
                    {"elemento_id": str(place_id), "categoria": "LUGAR", "contenido": "Hospital", "orden": 1},
                ],
                "enunciados": [{
                    "texto": "Ana trabaja en un hospital.",
                    "orden": 1,
                    "solucion": {
                        "personaje": str(occupation_id),
                        "ocupacion": str(character_id),
                        "lugar": str(place_id),
                    },
                }],
            },
        }

        response = self.client.post(reverse("exercise-list"), payload, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertFalse(Ejercicio.objects.exists())

    def test_search_objects_must_fit_inside_relative_scene(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        payload = {
            "nivel": str(level.nivel_id),
            "tipo": Ejercicio.Tipo.BUSCAR_OBJETOS,
            "orden": 1,
            "enunciado": "Encuentra el objeto.",
            "busqueda_objetos": {
                "escena_recurso": "scenes/cocina.png",
                "objetos": [{
                    "nombre": "Taza",
                    "pista": "Está sobre la mesa.",
                    "x": "0.80000",
                    "y": "0.80000",
                    "ancho": "0.20000",
                    "alto": "0.20000",
                    "orden": 1,
                }],
            },
        }
        response = self.client.post(reverse("exercise-list"), payload, format="json")

        self.assertEqual(response.status_code, 201, response.data)
        obj = ObjetoBuscable.objects.get(busqueda__ejercicio_id=response.data["ejercicio_id"])
        self.assertEqual(obj.x + obj.ancho, 1)
        update = self.client.patch(
            reverse("exercise-detail", kwargs={"ejercicio_id": response.data["ejercicio_id"]}),
            {
                "busqueda_objetos": {
                    "objetos": [{"objeto_id": str(obj.objeto_id), "x": "0.79000"}],
                },
            },
            format="json",
        )
        self.assertEqual(update.status_code, 200, update.data)
        obj.refresh_from_db()
        self.assertEqual(obj.x, Decimal("0.79000"))

        player = get_user_model().objects.create_user(
            email="search-player@example.com",
            password="secure-password-123",
            nombre="Jugador",
        )
        player_client = APIClient()
        player_client.force_authenticate(player)
        player_response = player_client.get(
            reverse("exercise-detail", kwargs={"ejercicio_id": response.data["ejercicio_id"]})
        )
        player_object = player_response.data["busqueda_objetos"]["objetos"][0]
        self.assertNotIn("x", player_object)
        self.assertNotIn("ancho", player_object)

    def test_offline_validation_is_separate_from_normal_offline_package(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        created = self.client.post(reverse("exercise-list"), self.sopa_payload(level), format="json")
        player = get_user_model().objects.create_user(
            email="offline-player@example.com",
            password="secure-password-123",
            nombre="Jugador",
        )
        player_client = APIClient()
        player_client.force_authenticate(player)

        package = player_client.get(
            reverse("offline-level-package", kwargs={"nivel_id": level.nivel_id})
        )
        validation = player_client.get(
            reverse("offline-level-validation", kwargs={"nivel_id": level.nivel_id})
        )

        self.assertEqual(package.status_code, 200)
        self.assertNotIn("fila_inicio", package.data["ejercicios"][0]["sopa_letras"]["palabras"][0])
        self.assertEqual(validation.status_code, 200)
        self.assertEqual(validation.data["ejercicios"][0]["palabras"][0]["columna_fin"], 3)

    def test_delete_exercise_and_reject_delete_after_attempt_exists(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.SELECCION,
            orden=1,
            enunciado="Pregunta",
        )
        response = self.client.delete(
            reverse("exercise-detail", kwargs={"ejercicio_id": exercise.ejercicio_id})
        )
        self.assertEqual(response.status_code, 204)
        self.assertFalse(Ejercicio.objects.filter(pk=exercise.pk).exists())

        protected = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.SELECCION,
            orden=2,
            enunciado="Pregunta protegida",
        )
        Intento.objects.create(jugador=self.admin, ejercicio=protected, tipo_intento=protected.tipo)
        response = self.client.delete(
            reverse("exercise-detail", kwargs={"ejercicio_id": protected.ejercicio_id})
        )
        self.assertEqual(response.status_code, 409)
        self.assertTrue(Ejercicio.objects.filter(pk=protected.pk).exists())

    def test_create_rolls_back_exercise_when_nested_write_fails(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel inicial")
        serializer = EjercicioActivityAdminSerializer(data=self.sopa_payload(level))
        self.assertTrue(serializer.is_valid(), serializer.errors)
        from unittest.mock import patch
        with patch(
            "apps.content.activity_serializers.PalabraSopaDeLetras.objects.create",
            side_effect=RuntimeError("fallo simulado al guardar la palabra"),
        ):
            with self.assertRaises(RuntimeError):
                serializer.save()
        self.assertFalse(Ejercicio.objects.exists())
        self.assertFalse(PalabraSopaDeLetras.objects.exists())


class LevelTwoSeedAndModelTests(TestCase):
    def test_seed_configures_passport_color_in_prompt_and_object_region(self):
        call_command("seed_level_two", passport_color="yellow")
        exercise = Nivel.objects.get(numero=2).ejercicios.get(orden=1)
        passport = exercise.busqueda_objetos.objetos.get()

        self.assertIn("yellow passport", exercise.enunciado)
        self.assertEqual(
            (passport.x, passport.y, passport.ancho, passport.alto),
            (Decimal("0.42000"), Decimal("0.34000"), Decimal("0.16000"), Decimal("0.32000")),
        )

    def test_seed_level_two_is_idempotent_and_validates_word_search_grid(self):
        from django.core.management import call_command

        call_command("seed_level_two")
        level = Nivel.objects.get(numero=2)
        passport_exercise = level.ejercicios.get(orden=1)
        self.assertEqual(passport_exercise.tipo, Ejercicio.Tipo.BUSCAR_OBJETOS)
        self.assertIn("blue passport", passport_exercise.enunciado)
        self.assertNotIn("color_correcto_provisional", passport_exercise.contenido)
        passport = passport_exercise.busqueda_objetos.objetos.get()
        self.assertEqual(
            (passport.x, passport.y, passport.ancho, passport.alto),
            (Decimal("0.22000"), Decimal("0.34000"), Decimal("0.16000"), Decimal("0.32000")),
        )
        first_ids = list(
            level.ejercicios.order_by("orden").values_list("ejercicio_id", flat=True)
        )
        self.assertEqual(len(first_ids), 8)

        # Second run preserves existing level and exercise IDs without duplicates
        call_command("seed_level_two")
        second_ids = list(
            level.ejercicios.order_by("orden").values_list("ejercicio_id", flat=True)
        )
        self.assertEqual(first_ids, second_ids)

        # Word search grid matches every word's coordinates
        ws = level.ejercicios.get(orden=3).sopa_letras
        for word in ws.palabras.all():
            dr = word.fila_fin - word.fila_inicio
            dc = word.columna_fin - word.columna_inicio
            steps = max(abs(dr), abs(dc))
            step_r = 0 if dr == 0 else dr // abs(dr)
            step_c = 0 if dc == 0 else dc // abs(dc)
            letters = "".join(
                ws.matriz[word.fila_inicio + i * step_r][word.columna_inicio + i * step_c]
                for i in range(steps + 1)
            )
            self.assertEqual(letters, word.palabra)

        # Matching exercise uses PERSONAJE + PAIS and passes model clean()
        matching_ex = level.ejercicios.get(orden=2)
        self.assertEqual(matching_ex.unir_lineas.enunciados.count(), 5)
        for sentence in matching_ex.unir_lineas.enunciados.all():
            sentence.solucion.full_clean()

