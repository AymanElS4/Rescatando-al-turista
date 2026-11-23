import uuid
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.content.models import Ejercicio, Nivel
from apps.progress.models import Intento, ProgresoNivel

from .models import EventoJugador


class AnalyticsAPITests(TestCase):
    def setUp(self):
        self.password = "secure-password-123"
        self.user = get_user_model().objects.create_user(
            email="analytics@example.com",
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

    def test_dashboard_aggregates_only_the_authenticated_users_records(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel")
        exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.SELECCION,
            orden=1,
            enunciado="Pregunta",
        )
        Intento.objects.create(
            jugador=self.user,
            ejercicio=exercise,
            tipo_intento=Ejercicio.Tipo.SELECCION,
            puntuacion=Decimal("80.00"),
        )
        Intento.objects.create(
            jugador=self.user,
            ejercicio=exercise,
            tipo_intento=Ejercicio.Tipo.ORAL,
            puntuacion=Decimal("100.00"),
        )
        ProgresoNivel.objects.create(
            jugador=self.user,
            nivel=level,
            estado=ProgresoNivel.Estado.COMPLETADO,
        )

        other_user = get_user_model().objects.create_user(
            email="otro@example.com",
            password=self.password,
            nombre="Otro",
        )
        Intento.objects.create(
            jugador=other_user,
            ejercicio=exercise,
            tipo_intento=Ejercicio.Tipo.SELECCION,
            puntuacion=Decimal("0.00"),
        )

        response = self.client.get(reverse("analytics-dashboard"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["intentos_totales"], 2)
        self.assertEqual(response.data["promedio_puntuacion"], 90.0)
        self.assertEqual(response.data["puntos_totales"], 180.0)
        self.assertEqual(response.data["niveles_completados"], 1)
        self.assertEqual(response.data["evaluaciones_orales"], 1)

    def test_event_creation_is_idempotent_and_rejects_another_users_id(self):
        event_id = uuid.uuid4()
        payload = {
            "evento_id": str(event_id),
            "tipo": EventoJugador.Tipo.SESION_INICIADA,
            "datos": {"origen": "prueba"},
        }

        first_response = self.client.post(
            reverse("track-event"),
            payload,
            format="json",
        )
        retry_response = self.client.post(
            reverse("track-event"),
            payload,
            format="json",
        )

        self.assertEqual(first_response.status_code, 201)
        self.assertEqual(retry_response.status_code, 200)
        self.assertEqual(EventoJugador.objects.filter(evento_id=event_id).count(), 1)

        other_user = get_user_model().objects.create_user(
            email="otro@example.com",
            password=self.password,
            nombre="Otro",
        )
        other_client = APIClient()
        self.authenticate(other_client, other_user, self.password)
        foreign_response = other_client.post(
            reverse("track-event"),
            payload,
            format="json",
        )

        self.assertEqual(foreign_response.status_code, 400)
        self.assertEqual(EventoJugador.objects.filter(evento_id=event_id).count(), 1)
