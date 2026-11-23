from django.test import TestCase
from django.db import IntegrityError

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


