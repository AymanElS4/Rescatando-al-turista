import copy
import json
import tempfile
from io import StringIO
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.management import CommandError, call_command
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .level_importer import CONTENT_DIR, LevelContentError, import_level, load_document, validate_document
from .models import Ejercicio, Nivel, ObjetoBuscable, PalabraSopaDeLetras

EXPECTED = {
    3: ["BUSCAR_OBJETOS", "UNIR_CON_LINEAS", "SOPA_DE_LETRAS"] + ["SELECCION"] * 5,
    4: ["BUSCAR_OBJETOS", "SOPA_DE_LETRAS", "UNIR_CON_LINEAS"] + ["SELECCION"] * 5,
    5: ["BUSCAR_OBJETOS", "UNIR_CON_LINEAS", "SOPA_DE_LETRAS"] + ["SELECCION"] * 5,
    6: ["BUSCAR_OBJETOS", "SOPA_DE_LETRAS", "UNIR_CON_LINEAS"] + ["SELECCION"] * 10,
}


class LevelDocumentTests(TestCase):
    def test_bundled_documents_are_valid(self):
        for number in EXPECTED:
            validate_document(load_document(CONTENT_DIR / f"level_{number}.json"))

    def test_import_creates_expected_structure_and_is_idempotent(self):
        for number, types in EXPECTED.items():
            call_command("import_level_content", level=number, stdout=StringIO())
            call_command(f"seed_level_{['', '', '', 'three', 'four', 'five', 'six'][number]}", stdout=StringIO())
            level = Nivel.objects.get(numero=number)
            exercises = list(level.ejercicios.order_by("orden"))
            self.assertEqual([e.tipo for e in exercises], types)
            self.assertTrue(all(e.obligatorio for e in exercises))
            for exercise in exercises:
                if exercise.tipo == "BUSCAR_OBJETOS":
                    self.assertEqual(ObjetoBuscable.objects.filter(busqueda__ejercicio=exercise).count(), 1)
                    self.assertEqual(len(exercise.contenido["senuelos"]), 3)
                    self.assertEqual(len(exercise.contenido["mensajes_error"]), 3)
                    target = ObjetoBuscable.objects.get(busqueda__ejercicio=exercise)
                    self.assertEqual(exercise.contenido["objetivo"]["x"], float(target.x))
                    self.assertEqual(exercise.contenido["objetivo"]["ancho"], float(target.ancho))
                if exercise.tipo == "SELECCION":
                    options = list(exercise.opciones.all())
                    self.assertEqual(len(options), 3)
                    self.assertEqual(sum(o.es_correcta for o in options), 1)
                    self.assertTrue(all(o.explicacion_es for o in options))
                    self.assertEqual(exercise.frases_objetivo, [])
                    self.assertTrue(exercise.contenido.get("pregunta"))
                if exercise.tipo == "SOPA_DE_LETRAS":
                    soup = exercise.sopa_letras
                    for word in soup.palabras.all():
                        r, c = word.fila_inicio, word.columna_inicio
                        dr = (word.fila_fin > r) - (word.fila_fin < r)
                        dc = (word.columna_fin > c) - (word.columna_fin < c)
                        letters = "".join(soup.matriz[r + dr * i][c + dc * i] for i in range(len(word.palabra)))
                        self.assertEqual(letters, word.palabra)
        self.assertEqual(Ejercicio.objects.filter(nivel__numero=3).count(), 8)
        self.assertEqual(Ejercicio.objects.filter(nivel__numero=6).count(), 13)

    def test_soup_is_deterministic(self):
        call_command("import_level_content", level=3, stdout=StringIO())
        first = [list(map(list, e.sopa_letras.matriz)) for e in Ejercicio.objects.filter(tipo="SOPA_DE_LETRAS")]
        call_command("import_level_content", level=3, stdout=StringIO())
        second = [list(map(list, e.sopa_letras.matriz)) for e in Ejercicio.objects.filter(tipo="SOPA_DE_LETRAS")]
        self.assertEqual(first, second)

    def test_dry_run_does_not_write(self):
        call_command("import_level_content", level=4, dry_run=True, stdout=StringIO())
        self.assertFalse(Nivel.objects.filter(numero=4).exists())

    def test_custom_file_and_validation_errors(self):
        data = load_document(CONTENT_DIR / "level_5.json")
        bad = copy.deepcopy(data)
        soup = next(e for e in bad["ejercicios"] if e["tipo"] == "SOPA_DE_LETRAS")
        soup["sopa"]["palabras"][0]["palabra"] = "SEA LION"
        with self.assertRaises(LevelContentError):
            validate_document(bad)
        bad = copy.deepcopy(data)
        search = bad["ejercicios"][0]
        search["busqueda"]["objeto"]["x"] = "0.95"
        with self.assertRaises(LevelContentError):
            validate_document(bad)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "custom_level.json"
            data["nivel"]["numero"] = 9
            path.write_text(json.dumps(data), encoding="utf-8")
            call_command("import_level_content", file=[str(path)], stdout=StringIO())
        self.assertTrue(Nivel.objects.filter(numero=9).exists())
        with self.assertRaises(CommandError):
            call_command("import_level_content", stdout=StringIO())

    def test_reimport_updates_text_without_duplicates(self):
        data = load_document(CONTENT_DIR / "level_3.json")
        import_level(data)
        data["ejercicios"][0]["enunciado"] = "Updated prompt"
        import_level(data)
        self.assertEqual(Ejercicio.objects.filter(nivel__numero=3).count(), 8)
        self.assertEqual(Ejercicio.objects.get(nivel__numero=3, orden=1).enunciado, "Updated prompt")


class SelectionExerciseTests(TestCase):
    def selection(self, data):
        return next(e for e in data["ejercicios"] if e["tipo"] == "SELECCION")

    def test_validation_rules(self):
        base = load_document(CONTENT_DIR / "level_3.json")
        for mutate in (
            lambda e: e.pop("opciones"),
            lambda e: e.update(opciones=e["opciones"][:1]),
            lambda e: [o.update(es_correcta=False) for o in e["opciones"]],
            lambda e: [o.update(es_correcta=True) for o in e["opciones"]],
            lambda e: e["opciones"][1].update(texto=e["opciones"][0]["texto"]),
            lambda e: e["opciones"][1].update(texto="  "),
        ):
            bad = copy.deepcopy(base)
            mutate(self.selection(bad))
            with self.assertRaises(LevelContentError):
                validate_document(bad)

    def test_reimport_keeps_option_ids_and_updates_feedback(self):
        data = load_document(CONTENT_DIR / "level_3.json")
        import_level(data)
        exercise = Ejercicio.objects.filter(nivel__numero=3, tipo="SELECCION").order_by("orden").first()
        before = {o.texto: o.opcion_id for o in exercise.opciones.all()}
        self.selection(data)["opciones"][1]["explicacion_es"] = "Nueva explicación"
        import_level(data)
        after = {o.texto: o.opcion_id for o in Ejercicio.objects.get(pk=exercise.pk).opciones.all()}
        self.assertEqual(before, after)
        self.assertTrue(exercise.opciones.filter(explicacion_es="Nueva explicación").exists())

    def test_option_with_attempts_is_not_deleted(self):
        from apps.progress.models import Intento, IntentoSeleccion
        data = load_document(CONTENT_DIR / "level_3.json")
        import_level(data)
        user = get_user_model().objects.create_user(email="sel@example.com", password="secure-password-123", nombre="Jugador")
        exercise = Ejercicio.objects.filter(nivel__numero=3, tipo="SELECCION").order_by("orden").first()
        wrong = exercise.opciones.filter(es_correcta=False).first()
        attempt = Intento.objects.create(jugador=user, ejercicio=exercise, tipo_intento="SELECCION", puntuacion=0, completado=False)
        IntentoSeleccion.objects.create(intento=attempt, opcion=wrong, respuesta_correcta=False)
        changed = copy.deepcopy(data)
        doc_exercise = next(e for e in changed["ejercicios"] if e["orden"] == exercise.orden)
        doc_exercise["opciones"] = [o for o in doc_exercise["opciones"] if o["texto"] != wrong.texto] + [
            {"texto": "A brand new option.", "es_correcta": False, "explicacion_es": "x"}]
        with self.assertRaises(LevelContentError):
            import_level(changed)
        self.assertTrue(exercise.opciones.filter(pk=wrong.pk).exists())


class LevelPlayThroughAPITests(TestCase):
    """Play the non-oral activities of every level through the real attempt API."""

    def setUp(self):
        self.user = get_user_model().objects.create_user(email="n36@example.com", password="secure-password-123", nombre="Jugador")
        self.client = APIClient()
        response = self.client.post(reverse("token_obtain_pair"), {"email": self.user.email, "password": "secure-password-123"}, format="json")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")

    def submit(self, payload):
        response = self.client.post(reverse("submit-attempt"), payload, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        return response.data

    def test_all_levels_can_be_solved(self):
        for number in EXPECTED:
            call_command("import_level_content", level=number, stdout=StringIO())
            level = Nivel.objects.get(numero=number)
            # Gate: mark previous levels as completed.
            from apps.progress.models import ProgresoNivel
            for previous in Nivel.objects.filter(numero__lt=number):
                ProgresoNivel.objects.update_or_create(jugador=self.user, nivel=previous, defaults={"estado": "COMPLETADO"})
            self.client.post(reverse("start-level", kwargs={"nivel_id": level.nivel_id}), format="json")
            for exercise in level.ejercicios.order_by("orden"):
                if exercise.tipo == "BUSCAR_OBJETOS":
                    target = ObjetoBuscable.objects.get(busqueda__ejercicio=exercise)
                    wrong = self.submit({"ejercicio": str(exercise.ejercicio_id), "objetos_encontrados": [
                        {"objeto_id": str(target.objeto_id), "x": "0.00100", "y": "0.00100"}]})
                    self.assertFalse(wrong["completado"])
                    ok = self.submit({"ejercicio": str(exercise.ejercicio_id), "objetos_encontrados": [
                        {"objeto_id": str(target.objeto_id),
                         "x": str(target.x + target.ancho / 2), "y": str(target.y + target.alto / 2)}]})
                    self.assertTrue(ok["completado"], ok)
                elif exercise.tipo == "SOPA_DE_LETRAS":
                    soup = exercise.sopa_letras
                    ok = self.submit({"ejercicio": str(exercise.ejercicio_id), "matriz": soup.matriz, "palabras_encontradas": [
                        {"palabra_id": str(w.palabra_id), "fila_inicio": w.fila_inicio, "columna_inicio": w.columna_inicio,
                         "fila_fin": w.fila_fin, "columna_fin": w.columna_fin} for w in soup.palabras.all()]})
                    self.assertTrue(ok["completado"], ok)
                elif exercise.tipo == "UNIR_CON_LINEAS":
                    answers = []
                    for statement in exercise.unir_lineas.enunciados.select_related("solucion"):
                        answers.append({"enunciado_union_id": str(statement.enunciado_union_id),
                                        "personaje": str(statement.solucion.personaje_id),
                                        "pais": str(statement.solucion.pais_id)})
                    ok = self.submit({"ejercicio": str(exercise.ejercicio_id), "respuestas_union": answers})
                    self.assertTrue(ok["completado"], ok)
                elif exercise.tipo == "SELECCION":
                    wrong = exercise.opciones.filter(es_correcta=False).first()
                    right = exercise.opciones.get(es_correcta=True)
                    bad = self.submit({"ejercicio": str(exercise.ejercicio_id), "tipo_intento": "SELECCION",
                                       "opcion_seleccionada": str(wrong.opcion_id)})
                    self.assertFalse(bad["completado"], bad)
                    ok = self.submit({"ejercicio": str(exercise.ejercicio_id), "tipo_intento": "SELECCION",
                                      "opcion_seleccionada": str(right.opcion_id)})
                    self.assertTrue(ok["completado"], ok)
