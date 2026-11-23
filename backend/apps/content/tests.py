from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Ejercicio, Nivel, Opcion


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
        self.client.force_authenticate(self.admin)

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
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        exercise = Ejercicio.objects.get(ejercicio_id=response.data["ejercicio_id"])
        self.assertEqual(exercise.opciones.count(), 2)

    def test_non_staff_cannot_create_level(self):
        user = get_user_model().objects.create_user(
            email="player@example.com",
            password="secure-password-123",
            nombre="Jugador",
        )
        self.client.force_authenticate(user)

        response = self.client.post(
            reverse("level-list"),
            {"numero": 1, "titulo": "Nivel inicial"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

