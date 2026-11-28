import uuid

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.content.models import Ejercicio, Nivel, Opcion
from apps.progress.models import Intento


class SyncAPITests(TestCase):
    def setUp(self):
        self.password = "secure-password-123"
        self.user = get_user_model().objects.create_user(
            email="sync@example.com",
            password=self.password,
            nombre="Jugador",
        )
        self.client = APIClient()
        self.authenticate(self.client, self.user, self.password)

    def authenticate(self, client, user, password):
        response = client.post(
            reverse("token_obtain_pair"),
            {"email": user.email, "password": password},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")

    def test_batch_processes_valid_attempt_and_retries_idempotently(self):
        first_level = Nivel.objects.create(numero=1, titulo="Primero")
        locked_level = Nivel.objects.create(numero=2, titulo="Segundo")
        first_exercise = self.create_selection_exercise(first_level, 1)
        locked_exercise = self.create_selection_exercise(locked_level, 1)
        first_attempt_id = uuid.uuid4()
        locked_attempt_id = uuid.uuid4()
        batch_key = uuid.uuid4()
        payload = {
            "clave_idempotencia": str(batch_key),
            "intentos": [
                self.attempt_data(first_attempt_id, first_exercise),
                self.attempt_data(locked_attempt_id, locked_exercise),
            ],
        }

        response = self.client.post(
            reverse("sync-attempts"),
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["cantidad_recibida"], 2)
        self.assertEqual(response.data["cantidad_procesada"], 1)
        self.assertEqual(response.data["resultado"]["intentos"][0]["estado"], "sincronizado")
        self.assertEqual(response.data["resultado"]["intentos"][1]["estado"], "error")
        self.assertEqual(Intento.objects.filter(jugador=self.user).count(), 1)

        retry_response = self.client.post(
            reverse("sync-attempts"),
            {"clave_idempotencia": str(batch_key), "intentos": []},
            format="json",
        )

        self.assertEqual(retry_response.status_code, 200)
        self.assertFalse(retry_response.data["nuevo"])
        self.assertEqual(retry_response.data["lote_id"], response.data["lote_id"])
        self.assertEqual(Intento.objects.filter(jugador=self.user).count(), 1)

        history_response = self.client.get(reverse("sync-history"))
        self.assertEqual(history_response.status_code, 200)
        self.assertEqual(len(history_response.data), 1)

    def test_offline_package_returns_exercise_and_public_option_fields(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel offline")
        exercise = self.create_selection_exercise(level, 1)

        response = self.client.get(
            reverse("offline-level-package", kwargs={"nivel_id": level.nivel_id})
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["nivel_id"], str(level.nivel_id))
        self.assertEqual(len(response.data["ejercicios"]), 1)
        serialized_exercise = response.data["ejercicios"][0]
        self.assertEqual(serialized_exercise["ejercicio_id"], str(exercise.ejercicio_id))
        self.assertEqual(serialized_exercise["opciones"][0]["texto"], "Correcta")
        self.assertNotIn("es_correcta", serialized_exercise["opciones"][0])

    def test_offline_validation_package_includes_selection_and_text_answers(self):
        level = Nivel.objects.create(numero=1, titulo="Validación offline")
        selection = self.create_selection_exercise(level, 1)
        additional_correct_option = Opcion.objects.create(
            ejercicio=selection,
            texto="También correcta",
            es_correcta=True,
        )
        Opcion.objects.create(
            ejercicio=selection,
            texto="Incorrecta",
            es_correcta=False,
        )
        text_exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.TEXTO_ALTERNATIVO,
            orden=2,
            enunciado="Escribe el saludo.",
        )
        Opcion.objects.create(
            ejercicio=text_exercise,
            texto="  Hola  ",
            es_correcta=True,
        )
        Opcion.objects.create(
            ejercicio=text_exercise,
            texto="Buenos días",
            es_correcta=True,
        )
        Opcion.objects.create(
            ejercicio=text_exercise,
            texto="Adiós",
            es_correcta=False,
        )

        response = self.client.get(
            reverse("offline-level-validation", kwargs={"nivel_id": level.nivel_id})
        )

        self.assertEqual(response.status_code, 200)
        validation_by_type = {
            exercise["tipo"]: exercise
            for exercise in response.data["ejercicios"]
        }
        selection_validation = validation_by_type[Ejercicio.Tipo.SELECCION]
        self.assertCountEqual(
            selection_validation["opciones_correctas"],
            [
                str(selection.opciones.get(texto="Correcta").opcion_id),
                str(additional_correct_option.opcion_id),
            ],
        )
        text_validation = validation_by_type[Ejercicio.Tipo.TEXTO_ALTERNATIVO]
        self.assertCountEqual(
            text_validation["respuestas_aceptadas"],
            ["hola", "buenos días"],
        )

    def create_selection_exercise(self, level, order):
        exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.SELECCION,
            orden=order,
            enunciado=f"Pregunta {order}",
        )
        Opcion.objects.create(ejercicio=exercise, texto="Correcta", es_correcta=True)
        return exercise

    def attempt_data(self, attempt_id, exercise):
        option = exercise.opciones.get(es_correcta=True)
        return {
            "intento_id": str(attempt_id),
            "ejercicio": str(exercise.ejercicio_id),
            "opcion_seleccionada": str(option.opcion_id),
        }
