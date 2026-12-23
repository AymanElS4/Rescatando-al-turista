import uuid
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.content.models import (
    BusquedaObjetos,
    Ejercicio,
    ElementoUnion,
    EnunciadoUnion,
    Nivel,
    ObjetoBuscable,
    Opcion,
    PalabraSopaDeLetras,
    SolucionEnunciadoUnion,
    SopaDeLetras,
    UnirConLineas,
)

from apps.avatars.models import Avatar, AvatarElemento, Elemento, Tienda

from .models import (
    Intento,
    ProgresoNivel,
    RegistroNivel,
    RecompensaEjercicio,
    ReinicioProgreso,
)


class ProgresoNivelTests(TestCase):
    def test_un_solo_progreso_por_jugador_y_nivel(self):
        user = get_user_model().objects.create_user(
            email="jugador@example.com",
            password="ClaveSegura123", nombre="Jugador")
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
        exercises = []
        correct_options = []
        incorrect_option = None
        for order in range(1, 5):
            exercise = Ejercicio.objects.create(
                nivel=first_level,
                tipo=Ejercicio.Tipo.SELECCION,
                orden=order,
                enunciado=f"Selecciona la respuesta correcta {order}.",
            )
            exercises.append(exercise)
            correct_options.append(Opcion.objects.create(
                ejercicio=exercise,
                texto="Correcta",
                es_correcta=True,
            ))
            if order == 1:
                incorrect_option = Opcion.objects.create(
                    ejercicio=exercise,
                    texto="Incorrecta",
                    es_correcta=False,
                    explicacion_es="Revisa el enunciado antes de responder.",
                )
        exercise = exercises[0]
        correct_option = correct_options[0]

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
        out_of_order_response = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(exercises[1].ejercicio_id),
                "opcion_seleccionada": str(correct_options[1].opcion_id),
            },
            format="json",
        )
        self.assertEqual(out_of_order_response.status_code, 400)

        failed_response = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(exercise.ejercicio_id),
                "opcion_seleccionada": str(incorrect_option.opcion_id),
            },
            format="json",
        )
        self.assertEqual(failed_response.status_code, 201)
        self.assertFalse(failed_response.data["completado"])
        self.assertFalse(failed_response.data["es_correcto"])
        self.assertEqual(failed_response.data["soles_ganados"], 0)
        self.assertEqual(
            failed_response.data["retroalimentaciones"][0]["mensaje_es"],
            "Revisa el enunciado antes de responder.",
        )

        submit_response = self.client.post(
            reverse("submit-attempt"),
            attempt_payload,
            format="json",
        )
        self.assertEqual(submit_response.status_code, 201)
        self.assertTrue(submit_response.data["created"])
        self.assertEqual(Decimal(submit_response.data["puntuacion"]),
                         Decimal("100.00"))
        self.assertEqual(submit_response.data["soles_ganados"],
                         exercise.recompensa_soles)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles,
                         exercise.recompensa_soles)

        retry_response = self.client.post(
            reverse("submit-attempt"),
            attempt_payload,
            format="json",
        )
        self.assertEqual(retry_response.status_code, 200)
        self.assertFalse(retry_response.data["created"])
        self.assertEqual(retry_response.data["soles_ganados"], 0)
        self.assertEqual(Intento.objects.filter(jugador=self.user).count(), 2)

        repeated_exercise = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(exercise.ejercicio_id),
                "opcion_seleccionada": str(correct_option.opcion_id),
            },
            format="json",
        )
        self.assertEqual(repeated_exercise.status_code, 201)
        self.assertTrue(repeated_exercise.data["completado"])
        self.assertEqual(repeated_exercise.data["soles_ganados"], 0)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles,
                         exercise.recompensa_soles)
        self.assertEqual(Intento.objects.filter(jugador=self.user).count(), 3)

        finalize_response = self.client.post(
            reverse("finalize-level", kwargs={"nivel_id": first_level.nivel_id}),
            format="json",
        )
        self.assertEqual(finalize_response.status_code, 400)
        self.assertIn(
            "Selecciona la respuesta correcta 2.",
            finalize_response.data["detail"],
        )
        self.assertEqual(RegistroNivel.objects.filter(jugador=self.user).count(), 0)

        for exercise, option in zip(exercises[1:], correct_options[1:]):
            response = self.client.post(
                reverse("submit-attempt"),
                {
                    "ejercicio": str(exercise.ejercicio_id),
                    "opcion_seleccionada": str(option.opcion_id),
                },
                format="json",
            )
            self.assertEqual(response.status_code, 201, response.data)

        shop = Tienda.objects.create(nombre="Personalización")
        cosmetic = Elemento.objects.create(
            tienda=shop,
            nombre="Chullo Dorado",
            categoria="head",
            recurso_visual="head_chullo_dorado",
            precio_soles=100,
        )
        finalize_response = self.client.post(
            reverse("finalize-level", kwargs={"nivel_id": first_level.nivel_id}),
            format="json",
        )
        self.assertEqual(finalize_response.status_code, 201)
        self.assertEqual(Decimal(finalize_response.data["puntaje_total"]),
                         Decimal("400.00"))
        self.assertEqual(finalize_response.data["cantidad_aciertos"], 4)
        self.assertEqual(finalize_response.data["cantidad_errores"], 1)
        self.assertEqual(finalize_response.data["soles_ganados"], 100)
        self.assertTrue(
            AvatarElemento.objects.get(
                avatar__jugador=self.user,
                elemento_id=cosmetic,
            ).equipado
        )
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
                "ejercicio": str(exercises[0].ejercicio_id),
                "opcion_seleccionada": str(correct_option.opcion_id),
            },
            format="json",
        )
        self.assertEqual(another_attempt.status_code, 201)
        self.assertTrue(another_attempt.data["completado"])
        self.assertEqual(another_attempt.data["soles_ganados"], 0)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles, 140)
        repeated_finalize = self.client.post(
            reverse("finalize-level", kwargs={"nivel_id": first_level.nivel_id}),
            format="json",
        )
        self.assertEqual(repeated_finalize.status_code, 200)
        self.assertEqual(repeated_finalize.data["soles_ganados"], 0)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles, 140)
        self.assertEqual(
            RecompensaEjercicio.objects.filter(jugador=self.user,
                                               ejercicio=exercise).count(),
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
        self.assertEqual(len(attempts_response.data["results"]), 7)
        self.assertEqual(records_response.status_code, 200)
        self.assertEqual(len(records_response.data["results"]), 1)

    def test_optional_exercises_do_not_block_progress_or_level_completion(self):
        level = Nivel.objects.create(numero=1, titulo="Ejercicios requeridos")
        exercises = []
        options = []
        for order, required in ((1, True), (2, False), (3, True)):
            exercise = Ejercicio.objects.create(
                nivel=level,
                tipo=Ejercicio.Tipo.SELECCION,
                orden=order,
                enunciado=f"Pregunta {order}.",
                obligatorio=required,
            )
            exercises.append(exercise)
            options.append(Opcion.objects.create(
                ejercicio=exercise,
                texto="Correcta",
                es_correcta=True,
            ))

        start_response = self.client.post(
            reverse("start-level", kwargs={"nivel_id": level.nivel_id}),
            format="json",
        )
        self.assertEqual(start_response.status_code, 200)
        self.assertEqual(start_response.data["ejercicios_totales"], 2)

        for exercise, option in ((exercises[0], options[0]), (exercises[2], options[2])):
            response = self.client.post(
                reverse("submit-attempt"),
                {
                    "ejercicio": str(exercise.ejercicio_id),
                    "opcion_seleccionada": str(option.opcion_id),
                },
                format="json",
            )
            self.assertEqual(response.status_code, 201, response.data)
            self.assertTrue(response.data["completado"])

        finalize_response = self.client.post(
            reverse("finalize-level", kwargs={"nivel_id": level.nivel_id}),
            format="json",
        )
        self.assertEqual(finalize_response.status_code, 201, finalize_response.data)
        self.assertEqual(finalize_response.data["cantidad_aciertos"], 2)
        self.assertEqual(RegistroNivel.objects.filter(jugador=self.user, nivel=level).count(), 1)

    def test_all_activity_types_use_the_same_attempt_and_reward_flow(self):
        level = Nivel.objects.create(numero=1, titulo="Actividades")

        soup_exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.SOPA_DE_LETRAS,
            orden=1,
            enunciado="Encuentra la palabra.",
        )
        soup = SopaDeLetras.objects.create(
            ejercicio=soup_exercise,
            filas=1,
            columnas=1,
            matriz=[["A"]],
        )
        word = PalabraSopaDeLetras.objects.create(
            sopa=soup,
            palabra="A",
            recurso_visual="a.png",
            orden=1,
            fila_inicio=0,
            columna_inicio=0,
            fila_fin=0,
            columna_fin=0,
        )

        join_exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.UNIR_CON_LINEAS,
            orden=2,
            enunciado="Relaciona los elementos.",
        )
        join = UnirConLineas.objects.create(ejercicio=join_exercise)
        character = ElementoUnion.objects.create(
            ejercicio_union=join,
            categoria=ElementoUnion.Categoria.PERSONAJE,
            contenido="Ana",
            orden=1,
        )
        occupation = ElementoUnion.objects.create(
            ejercicio_union=join,
            categoria=ElementoUnion.Categoria.OCUPACION,
            contenido="Doctora",
            orden=1,
        )
        place = ElementoUnion.objects.create(
            ejercicio_union=join,
            categoria=ElementoUnion.Categoria.LUGAR,
            contenido="Hospital",
            orden=1,
        )
        sentence = EnunciadoUnion.objects.create(
            ejercicio_union=join,
            texto="Ana trabaja en el hospital.",
            orden=1,
        )
        SolucionEnunciadoUnion.objects.create(
            enunciado=sentence,
            personaje=character,
            ocupacion=occupation,
            lugar=place,
        )

        search_exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.BUSCAR_OBJETOS,
            orden=3,
            enunciado="Encuentra el objeto.",
        )
        search = BusquedaObjetos.objects.create(
            ejercicio=search_exercise,
            escena_recurso="escena.png",
        )
        target = ObjetoBuscable.objects.create(
            busqueda=search,
            nombre="Libro",
            recurso_visual="libro.png",
            x=Decimal("0.2"),
            y=Decimal("0.2"),
            ancho=Decimal("0.4"),
            alto=Decimal("0.4"),
            orden=1,
        )

        oral_exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.ORAL,
            orden=4,
            enunciado="Hola.",
        )
        self.client.post(
            reverse("start-level", kwargs={"nivel_id": level.nivel_id}),
            format="json",
        )

        wrong_word = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(soup_exercise.ejercicio_id),
                "palabras_encontradas": [{
                    "palabra_id": str(word.palabra_id),
                    "fila_inicio": 0,
                    "columna_inicio": 0,
                    "fila_fin": 1,
                    "columna_fin": 1,
                }],
            },
            format="json",
        )
        self.assertEqual(wrong_word.status_code, 201, wrong_word.data)
        self.assertFalse(wrong_word.data["completado"])
        self.assertEqual(wrong_word.data["soles_ganados"], 0)
        self.assertTrue(wrong_word.data["retroalimentaciones"])

        out_of_order_response = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(join_exercise.ejercicio_id),
                "respuestas_union": [{
                    "enunciado_union_id": str(sentence.enunciado_union_id),
                    "personaje": str(character.elemento_id),
                    "ocupacion": str(occupation.elemento_id),
                    "lugar": str(occupation.elemento_id),
                }],
            },
            format="json",
        )
        self.assertEqual(out_of_order_response.status_code, 400)
        self.assertIn(
            "Encuentra la palabra.",
            out_of_order_response.data["detail"],
        )

        soup_response = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(soup_exercise.ejercicio_id),
                "palabras_encontradas": [{
                    "palabra_id": str(word.palabra_id),
                    "fila_inicio": 0,
                    "columna_inicio": 0,
                    "fila_fin": 0,
                    "columna_fin": 0,
                }],
            },
            format="json",
        )
        wrong_join_response = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(join_exercise.ejercicio_id),
                "respuestas_union": [{
                    "enunciado_union_id": str(sentence.enunciado_union_id),
                    "personaje": str(character.elemento_id),
                    "ocupacion": str(occupation.elemento_id),
                    "lugar": str(occupation.elemento_id),
                }],
            },
            format="json",
        )
        join_response = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(join_exercise.ejercicio_id),
                "respuestas_union": [{
                    "enunciado_union_id": str(sentence.enunciado_union_id),
                    "personaje": str(character.elemento_id),
                    "ocupacion": str(occupation.elemento_id),
                    "lugar": str(place.elemento_id),
                }],
            },
            format="json",
        )
        wrong_search_response = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(search_exercise.ejercicio_id),
                "objetos_encontrados": [{
                    "objeto_id": str(target.objeto_id),
                    "x": "0.80000",
                    "y": "0.80000",
                }],
            },
            format="json",
        )
        search_response = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(search_exercise.ejercicio_id),
                "objetos_encontrados": [{
                    "objeto_id": str(target.objeto_id),
                    "x": "0.40000",
                    "y": "0.40000",
                }],
            },
            format="json",
        )

        self.assertEqual(soup_response.status_code, 201, soup_response.data)
        self.assertEqual(wrong_join_response.status_code, 201,
                         wrong_join_response.data)
        self.assertFalse(wrong_join_response.data["completado"])
        self.assertTrue(wrong_join_response.data["retroalimentaciones"])
        self.assertEqual(wrong_search_response.status_code, 201,
                         wrong_search_response.data)
        self.assertFalse(wrong_search_response.data["completado"])
        self.assertTrue(wrong_search_response.data["retroalimentaciones"])
        self.assertEqual(join_response.status_code, 201, join_response.data)
        self.assertEqual(search_response.status_code, 201,
                         search_response.data)
        for response in (soup_response, join_response, search_response):
            self.assertTrue(response.data["completado"])
            self.assertEqual(response.data["soles_ganados"], 10)

        with (
            patch(
                "apps.speech.views.VoiceService.transcribe_wav",
                return_value={"text": "hola", "confidence": 0.9},
            ),
            patch(
                "apps.speech.views.SpeechEvaluator.evaluate",
                return_value={"score": Decimal("49.99")},
            ),
        ):
            failed_oral_response = self.client.post(
                reverse("evaluate-speech"),
                {
                    "ejercicio": str(oral_exercise.ejercicio_id),
                    "audio": SimpleUploadedFile(
                        "respuesta-fallida.wav",
                        b"audio",
                        content_type="audio/wav",
                    ),
                },
                format="multipart",
            )

        with (
            patch(
                "apps.speech.views.VoiceService.transcribe_wav",
                return_value={"text": "hola", "confidence": 0.9},
            ),
            patch(
                "apps.speech.views.SpeechEvaluator.evaluate",
                return_value={"score": Decimal("50.00")},
            ),
        ):
            oral_response = self.client.post(
                reverse("evaluate-speech"),
                {
                    "ejercicio": str(oral_exercise.ejercicio_id),
                    "audio": SimpleUploadedFile(
                        "respuesta-correcta.wav",
                        b"audio",
                        content_type="audio/wav",
                    ),
                },
                format="multipart",
            )

        self.assertEqual(failed_oral_response.status_code, 201,
                         failed_oral_response.data)
        self.assertFalse(failed_oral_response.data["completado"])
        self.assertEqual(failed_oral_response.data["puntuacion_coincidencia"],
                         Decimal("49.99"))
        self.assertEqual(failed_oral_response.data["soles_ganados"], 0)
        self.assertTrue(failed_oral_response.data["retroalimentaciones"])
        self.assertEqual(oral_response.status_code, 201, oral_response.data)
        self.assertTrue(oral_response.data["completado"])
        self.assertEqual(oral_response.data["puntuacion_coincidencia"],
                         Decimal("50.00"))
        self.assertEqual(oral_response.data["soles_ganados"], 10)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles, 40)

        finalize_response = self.client.post(
            reverse("finalize-level", kwargs={"nivel_id": level.nivel_id}),
            format="json",
        )
        self.assertEqual(finalize_response.status_code, 201,
                         finalize_response.data)
        self.assertEqual(Decimal(finalize_response.data["puntaje_total"]),
                         Decimal("350.00"))
        self.assertEqual(finalize_response.data["cantidad_aciertos"], 4)
        self.assertEqual(finalize_response.data["cantidad_errores"], 4)
        self.assertEqual(finalize_response.data["soles_ganados"], 100)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles, 140)

    def test_reset_current_level_preserves_attempt_history_and_wallet(self):
        level = Nivel.objects.create(numero=1, titulo="Nivel reiniciable")
        exercises = [
            Ejercicio.objects.create(
                nivel=level,
                tipo=Ejercicio.Tipo.SELECCION,
                orden=order,
                enunciado=f"Pregunta {order}.",
            )
            for order in range(1, 3)
        ]
        options = [
            Opcion.objects.create(ejercicio=exercise, texto="Sí",
                                  es_correcta=True)
            for exercise in exercises
        ]
        self.client.post(
            reverse("start-level", kwargs={"nivel_id": level.nivel_id}),
            format="json",
        )
        first_attempt = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(exercises[0].ejercicio_id),
                "opcion_seleccionada": str(options[0].opcion_id),
            },
            format="json",
        )
        self.assertEqual(first_attempt.status_code, 201)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles, 10)

        reset_response = self.client.post(
            reverse("reset-level", kwargs={"nivel_id": level.nivel_id}),
            format="json",
        )

        self.assertEqual(reset_response.status_code, 201, reset_response.data)
        self.assertEqual(reset_response.data["reinicio"]["ejercicios_completados"], 1)
        self.assertEqual(reset_response.data["reinicio"]["ejercicios_totales"], 2)
        self.assertEqual(reset_response.data["progreso"]["estado"], ProgresoNivel.Estado.DISPONIBLE)
        self.assertEqual(reset_response.data["progreso"]["ejercicios_completados"], 0)
        self.assertEqual(Intento.objects.filter(jugador=self.user).count(), 1)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles, 10)
        self.assertEqual(ReinicioProgreso.objects.filter(jugador=self.user).count(), 1)

        self.client.post(
            reverse("start-level", kwargs={"nivel_id": level.nivel_id}),
            format="json",
        )
        replay_response = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(exercises[0].ejercicio_id),
                "opcion_seleccionada": str(options[0].opcion_id),
            },
            format="json",
        )
        second_response = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(exercises[1].ejercicio_id),
                "opcion_seleccionada": str(options[1].opcion_id),
            },
            format="json",
        )
        self.assertEqual(replay_response.data["soles_ganados"], 0)
        self.assertEqual(second_response.data["soles_ganados"], 10)
        self.assertEqual(Avatar.objects.get(jugador=self.user).soles, 20)
        self.assertEqual(
            self.client.get(reverse("progress-reset-history")).data["results"][0]["nivel_numero"],
            1,
        )
        finalize_response = self.client.post(
            reverse("finalize-level", kwargs={"nivel_id": level.nivel_id}),
            format="json",
        )
        self.assertEqual(finalize_response.status_code, 201)
        self.assertEqual(finalize_response.data["soles_ganados"], 100)
        completed_reset = self.client.post(
            reverse("reset-level", kwargs={"nivel_id": level.nivel_id}),
            format="json",
        )
        self.assertEqual(completed_reset.status_code, 201, completed_reset.data)
        self.assertEqual(
            completed_reset.data["reinicio"]["estado_anterior"],
            ProgresoNivel.Estado.COMPLETADO,
        )

    def test_level_two_activities_validation_and_level_one_bag_coordinates(self):
        from django.core.management import call_command

        call_command("seed_level_one")
        call_command("seed_level_two")

        level1 = Nivel.objects.get(numero=1)
        level2 = Nivel.objects.get(numero=2)
        level1_progress = ProgresoNivel.objects.create(
            jugador=self.user,
            nivel=level1,
            estado=ProgresoNivel.Estado.DISPONIBLE,
        )

        # Level 1 bag search accepts rendered blue suitcase point (0.50000, 0.61209)
        bag_ex = level1.ejercicios.get(tipo=Ejercicio.Tipo.BUSCAR_OBJETOS)
        bag_obj = bag_ex.busqueda_objetos.objetos.first()
        wrong_bag = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(bag_ex.ejercicio_id),
                "objetos_encontrados": [{"objeto_id": str(bag_obj.objeto_id), "x": "0.50000", "y": "0.39732"}],
            },
            format="json",
        )
        self.assertEqual(wrong_bag.status_code, 201)
        self.assertFalse(wrong_bag.data["completado"])

        right_bag = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(bag_ex.ejercicio_id),
                "objetos_encontrados": [{"objeto_id": str(bag_obj.objeto_id), "x": "0.50000", "y": "0.61209"}],
            },
            format="json",
        )
        self.assertEqual(right_bag.status_code, 201)
        self.assertTrue(right_bag.data["completado"])

        level1_progress.estado = ProgresoNivel.Estado.COMPLETADO
        level1_progress.save(update_fields=("estado",))
        ProgresoNivel.objects.create(
            jugador=self.user,
            nivel=level2,
            estado=ProgresoNivel.Estado.DISPONIBLE,
        )

        # Level 2 Activity 1: Passport object search (incorrect then correct)
        passport_ex = level2.ejercicios.get(orden=1)
        self.assertEqual(passport_ex.tipo, Ejercicio.Tipo.BUSCAR_OBJETOS)
        passport_obj = passport_ex.busqueda_objetos.objetos.first()
        res = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(passport_ex.ejercicio_id),
                "objetos_encontrados": [{"objeto_id": str(passport_obj.objeto_id), "x": "0.88021", "y": "0.84259"}],
            },
            format="json",
        )
        self.assertFalse(res.data["completado"])
        res = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(passport_ex.ejercicio_id),
                "objetos_encontrados": [{"objeto_id": str(passport_obj.objeto_id), "x": "0.11979", "y": "0.67593"}],
            },
            format="json",
        )
        self.assertTrue(res.data["completado"])

        # Level 2 Activity 2: Travelers & Countries matching (incorrect then correct)
        matching_ex = level2.ejercicios.get(orden=2)
        sentences = list(matching_ex.unir_lineas.enunciados.order_by("orden"))
        wrong_pairs = [
            {
                "enunciado_union_id": str(s.enunciado_union_id),
                "personaje": str(s.solucion.personaje_id),
                "pais": str(sentences[(idx + 1) % len(sentences)].solucion.pais_id),
            }
            for idx, s in enumerate(sentences)
        ]
        res = self.client.post(
            reverse("submit-attempt"),
            {"ejercicio": str(matching_ex.ejercicio_id), "respuestas_union": wrong_pairs},
            format="json",
        )
        self.assertFalse(res.data["completado"])

        right_pairs = [
            {
                "enunciado_union_id": str(s.enunciado_union_id),
                "personaje": str(s.solucion.personaje_id),
                "pais": str(s.solucion.pais_id),
            }
            for s in sentences
        ]
        res = self.client.post(
            reverse("submit-attempt"),
            {"ejercicio": str(matching_ex.ejercicio_id), "respuestas_union": right_pairs},
            format="json",
        )
        self.assertTrue(res.data["completado"])

        # Level 2 Activity 3: Word search (incorrect then correct)
        ws_ex = level2.ejercicios.get(orden=3)
        words = list(ws_ex.sopa_letras.palabras.all())
        res = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(ws_ex.ejercicio_id),
                "palabras_encontradas": [
                    {
                        "palabra_id": str(words[0].palabra_id),
                        "fila_inicio": 1,
                        "columna_inicio": 0,
                        "fila_fin": 1,
                        "columna_fin": 4,
                    }
                ],
            },
            format="json",
        )
        self.assertFalse(res.data["completado"])

        res = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(ws_ex.ejercicio_id),
                "palabras_encontradas": [
                    {
                        "palabra_id": str(w.palabra_id),
                        "fila_inicio": w.fila_inicio,
                        "columna_inicio": w.columna_inicio,
                        "fila_fin": w.fila_fin,
                        "columna_fin": w.columna_fin,
                    }
                    for w in words
                ],
            },
            format="json",
        )
        self.assertTrue(res.data["completado"])

    def test_word_search_validates_dynamic_randomized_matrix(self):
        level = Nivel.objects.create(numero=1, titulo="Sopa dinámica")
        soup_ex = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.SOPA_DE_LETRAS,
            orden=1,
            enunciado="Encuentra la palabra.",
        )
        soup = SopaDeLetras.objects.create(
            ejercicio=soup_ex,
            filas=4,
            columnas=4,
            matriz=[
                list("LIMA"),
                list("ABCD"),
                list("EFGH"),
                list("IJKL"),
            ],
        )
        word = PalabraSopaDeLetras.objects.create(
            sopa=soup,
            palabra="LIMA",
            traduccion="Lima",
            pista="Ciudad",
            recurso_visual="",
            orden=1,
            fila_inicio=0,
            columna_inicio=0,
            fila_fin=0,
            columna_fin=3,
        )
        ProgresoNivel.objects.create(
            jugador=self.user,
            nivel=level,
            estado=ProgresoNivel.Estado.DISPONIBLE,
        )
        dynamic_matrix = [
            list("ZXLZ"),
            list("ZXIZ"),
            list("ZXMZ"),
            list("ZXAZ"),
        ]
        res = self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(soup_ex.ejercicio_id),
                "matriz": dynamic_matrix,
                "palabras_encontradas": [{
                    "palabra_id": str(word.palabra_id),
                    "fila_inicio": 0,
                    "columna_inicio": 2,
                    "fila_fin": 3,
                    "columna_fin": 2,
                }],
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.data)
        self.assertTrue(res.data["completado"])
        self.assertTrue(res.data["es_correcto"])

    def test_reset_level_blocks_subsequent_levels_and_clears_active_records(self):
        levels = [
            Nivel.objects.create(numero=num, titulo=f"Nivel {num}")
            for num in (1, 2, 3)
        ]
        exercises = [
            Ejercicio.objects.create(
                nivel=level,
                tipo=Ejercicio.Tipo.SELECCION,
                orden=1,
                enunciado=f"Pregunta nivel {level.numero}.",
            )
            for level in levels
        ]
        options = [
            Opcion.objects.create(ejercicio=exercise, texto="Correcta", es_correcta=True)
            for exercise in exercises
        ]

        # Completar niveles 1 y 2 para desbloquear el nivel 3
        for idx in (0, 1):
            start_res = self.client.post(
                reverse("start-level", kwargs={"nivel_id": levels[idx].nivel_id}),
                format="json",
            )
            self.assertEqual(start_res.status_code, 200, start_res.data)
            submit_res = self.client.post(
                reverse("submit-attempt"),
                {
                    "ejercicio": str(exercises[idx].ejercicio_id),
                    "opcion_seleccionada": str(options[idx].opcion_id),
                },
                format="json",
            )
            self.assertEqual(submit_res.status_code, 201, submit_res.data)
            fin_res = self.client.post(
                reverse("finalize-level", kwargs={"nivel_id": levels[idx].nivel_id}),
                format="json",
            )
            self.assertEqual(fin_res.status_code, 201, fin_res.data)

        records_before = self.client.get(reverse("level-records"))
        self.assertEqual(records_before.status_code, 200)
        self.assertEqual(len(records_before.data["results"]), 2)
        self.assertEqual(
            ProgresoNivel.objects.get(jugador=self.user, nivel=levels[2]).estado,
            ProgresoNivel.Estado.DISPONIBLE,
        )

        # Reiniciar Nivel 2: Nivel 1 sigue completado, Nivel 2 queda disponible y Nivel 3 se bloquea
        reset_l2 = self.client.post(
            reverse("reset-level", kwargs={"nivel_id": levels[1].nivel_id}),
            format="json",
        )
        self.assertEqual(reset_l2.status_code, 201, reset_l2.data)
        self.assertEqual(
            ProgresoNivel.objects.get(jugador=self.user, nivel=levels[0]).estado,
            ProgresoNivel.Estado.COMPLETADO,
        )
        self.assertEqual(
            ProgresoNivel.objects.get(jugador=self.user, nivel=levels[1]).estado,
            ProgresoNivel.Estado.DISPONIBLE,
        )
        self.assertEqual(
            ProgresoNivel.objects.get(jugador=self.user, nivel=levels[2]).estado,
            ProgresoNivel.Estado.BLOQUEADO,
        )
        blocked_l3_start = self.client.post(
            reverse("start-level", kwargs={"nivel_id": levels[2].nivel_id}),
            format="json",
        )
        self.assertEqual(blocked_l3_start.status_code, 400)

        records_after_l2_reset = self.client.get(reverse("level-records"))
        self.assertEqual(len(records_after_l2_reset.data["results"]), 1)
        self.assertEqual(
            str(records_after_l2_reset.data["results"][0]["nivel"]),
            str(levels[0].nivel_id),
        )

        # Volver a completar Nivel 2: no vuelve a dar los 100 soles de finalización, pero vuelve a abrir Nivel 3
        self.client.post(
            reverse("start-level", kwargs={"nivel_id": levels[1].nivel_id}),
            format="json",
        )
        self.client.post(
            reverse("submit-attempt"),
            {
                "ejercicio": str(exercises[1].ejercicio_id),
                "opcion_seleccionada": str(options[1].opcion_id),
            },
            format="json",
        )
        recomplete_l2 = self.client.post(
            reverse("finalize-level", kwargs={"nivel_id": levels[1].nivel_id}),
            format="json",
        )
        self.assertEqual(recomplete_l2.status_code, 201, recomplete_l2.data)
        self.assertEqual(recomplete_l2.data["soles_ganados"], 0)
        self.assertEqual(
            ProgresoNivel.objects.get(jugador=self.user, nivel=levels[2]).estado,
            ProgresoNivel.Estado.DISPONIBLE,
        )
        self.assertEqual(len(self.client.get(reverse("level-records")).data["results"]), 2)

        # Reiniciar Nivel 1: tanto Nivel 2 como Nivel 3 quedan BLOQUEADOS y la bitácora sin registros activos
        reset_l1 = self.client.post(
            reverse("reset-level", kwargs={"nivel_id": levels[0].nivel_id}),
            format="json",
        )
        self.assertEqual(reset_l1.status_code, 201, reset_l1.data)
        self.assertEqual(
            ProgresoNivel.objects.get(jugador=self.user, nivel=levels[0]).estado,
            ProgresoNivel.Estado.DISPONIBLE,
        )
        self.assertEqual(
            ProgresoNivel.objects.get(jugador=self.user, nivel=levels[1]).estado,
            ProgresoNivel.Estado.BLOQUEADO,
        )
        self.assertEqual(
            ProgresoNivel.objects.get(jugador=self.user, nivel=levels[2]).estado,
            ProgresoNivel.Estado.BLOQUEADO,
        )
        self.assertEqual(
            self.client.post(
                reverse("start-level", kwargs={"nivel_id": levels[1].nivel_id}),
                format="json",
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                reverse("start-level", kwargs={"nivel_id": levels[2].nivel_id}),
                format="json",
            ).status_code,
            400,
        )
        self.assertEqual(self.client.get(reverse("level-records")).data["results"], [])

        progress_list = {
            str(item["nivel"]): item
            for item in self.client.get(reverse("my-progress")).data["results"]
        }
        self.assertTrue(progress_list[str(levels[0].nivel_id)]["recompensa_otorgada"])
        self.assertTrue(progress_list[str(levels[1].nivel_id)]["recompensa_otorgada"])
