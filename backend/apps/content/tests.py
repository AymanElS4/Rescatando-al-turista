from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.progress.models import Intento

from .models import AudioMaterial, Ejercicio, Nivel, Opcion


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

