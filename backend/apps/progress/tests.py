from django.test import TestCase
from django.contrib.auth import get_user_model
from django.db import IntegrityError

from apps.content.models import Ejercicio, Nivel
from .models import ProgresoNivel


class ProgresoNivelTests(TestCase):
    def test_un_solo_progreso_por_jugador_y_nivel(self):
        user = get_user_model().objects.create_user(email="jugador@example.com", password="ClaveSegura123", nombre="Jugador")
        nivel = Nivel.objects.create(numero=1, titulo="Primer nivel")
        ProgresoNivel.objects.create(jugador=user, nivel=nivel)
        with self.assertRaises(IntegrityError):
            ProgresoNivel.objects.create(jugador=user, nivel=nivel)
