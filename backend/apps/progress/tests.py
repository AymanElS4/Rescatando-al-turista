import uuid
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.content.models import Ejercicio, Nivel, Opcion

from apps.avatars.models import Avatar

from .models import Intento, ProgresoNivel, RegistroNivel, RecompensaEjercicio


class ProgresoNivelTests(TestCase):
    def test_un_solo_progreso_por_jugador_y_nivel(self):
        user = get_user_model().objects.create_user(email="jugador@example.com", password="ClaveSegura123", nombre="Jugador")
        nivel = Nivel.objects.create(numero=1, titulo="Primer nivel")
        ProgresoNivel.objects.create(jugador=user, nivel=nivel)
        with self.assertRaises(IntegrityError):
            ProgresoNivel.objects.create(jugador=user, nivel=nivel)


class ProgressWorkflowAPITests(TestCase):
    def setUp(self):
        self.password = "secure-password-123"
        self.user = get_user_model().objects.create_user(
            email="progreso@example.com",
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

    def test_level_gate_attempt_idempotency_and_completion(self):
        first_level = Nivel.objects.create(numero=1, titulo="Primero")
        next_level = Nivel.objects.create(numero=2, titulo="Segundo")
        exercise = Ejercicio.objects.create(
            nivel=first_level,
            tipo=Ejercicio.Tipo.SELECCION,
            orden=1,
            enunciado="Selecciona la respuesta correcta.",
        )
        correct_option = Opcion.objects.create(
            ejercicio=exercise,
            texto="Correcta",
            es_correcta=True,
        )

        blocked_response = self.client.post(
            reverse("start-level", kwargs={"nivel_id": next_level.nivel_id}),
            format="json",
        )
        self.assertEqual(blocked_response.status_code, 400)
        self.assertFalse(
            ProgresoNivel.objects.filter(jugador=self.user, nivel=next_level).exists()
        )

        start_response = self.client.post(
            reverse("start-level", kwargs={"nivel_id": first_level.nivel_id}),
            format="json",
        )
        self.assertEqual(start_response.status_code, 200)
        self.assertEqual(start_response.data["estado"], ProgresoNivel.Estado.EN_PROGRESO)

        intento_id = uuid.uuid4()
        attempt_payload = {
            "intento_id": str(intento_id),
            "ejercicio": str(exercise.ejercicio_id),
            "opcion_seleccionada": str(correct_option.opcion_id),
        }
        submit_response = self.client.post(
            reverse("submit-attempt"),
            attempt_payload,
            format="json",
        )
        self.assertEqual(submit_response.status_code, 201)
        self.assertTrue(submit_response.data["created"])
        self.assertEqual(Decimal(submit_response.data["puntuacion"]), Decimal("100.00"))
        self.assertEqual(submit_response.data["soles_ganados"], exercise.recompensa_soles)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles, exercise.recompensa_soles)

        retry_response = self.client.post(
            reverse("submit-attempt"),
            attempt_payload,
            format="json",
        )
        self.assertEqual(retry_response.status_code, 200)
        self.assertFalse(retry_response.data["created"])
        self.assertEqual(retry_response.data["soles_ganados"], 0)
        self.assertEqual(Intento.objects.filter(jugador=self.user).count(), 1)

        finalize_response = self.client.post(
            reverse("finalize-level", kwargs={"nivel_id": first_level.nivel_id}),
            format="json",
        )
        self.assertEqual(finalize_response.status_code, 201)
        self.assertEqual(Decimal(finalize_response.data["puntaje_total"]), Decimal("100.00"))
        self.assertEqual(finalize_response.data["cantidad_aciertos"], 1)
        self.assertEqual(finalize_response.data["cantidad_errores"], 0)
        self.assertEqual(RegistroNivel.objects.filter(jugador=self.user).count(), 1)
        self.assertEqual(
            ProgresoNivel.objects.get(jugador=self.user, nivel=first_level).estado,
            ProgresoNivel.Estado.COMPLETADO,
        )
        self.assertEqual(
            ProgresoNivel.objects.get(jugador=self.user, nivel=next_level).estado,
            ProgresoNivel.Estado.DISPONIBLE,
        )

        another_attempt = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(exercise.ejercicio_id),
                "opcion_seleccionada": str(correct_option.opcion_id),
            },
            format="json",
        )
        self.assertEqual(another_attempt.status_code, 201)
        self.assertEqual(another_attempt.data["soles_ganados"], 0)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles, exercise.recompensa_soles)
        self.assertEqual(
            RecompensaEjercicio.objects.filter(jugador=self.user, ejercicio=exercise).count(),
            1,
        )

        unlocked_response = self.client.post(
            reverse("start-level", kwargs={"nivel_id": next_level.nivel_id}),
            format="json",
        )
        self.assertEqual(unlocked_response.status_code, 200)

        attempts_response = self.client.get(reverse("my-attempts"))
        records_response = self.client.get(reverse("level-records"))
        self.assertEqual(attempts_response.status_code, 200)
        self.assertEqual(len(attempts_response.data["results"]), 2)
        self.assertEqual(records_response.status_code, 200)
        self.assertEqual(len(records_response.data["results"]), 1)
