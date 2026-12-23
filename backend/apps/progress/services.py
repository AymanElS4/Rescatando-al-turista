import uuid
from decimal import Decimal

from django.db import transaction
from django.db.models import Max, Sum
from django.utils import timezone
from rest_framework.exceptions import NotFound, ValidationError

from apps.avatars.models import Avatar, AvatarElemento, Elemento
from apps.content.models import Ejercicio, Nivel

from .models import (
    Intento,
    IntentoOral,
    IntentoSeleccion,
    IntentoTextoAlternativo,
    ObjetoEncontrado,
    ProgresoNivel,
    RecompensaEjercicio,
    RegistroNivel,
    Retroalimentacion,
    ReinicioProgreso,
    ResultadoVerificacionOral,
)

ORAL_PASSING_SCORE = Decimal("50")


class ProgressService:
    @staticmethod
    def get_or_create_progress(user, level):
        first_level = Nivel.objects.order_by("numero").first()
        initial_state = (
            ProgresoNivel.Estado.DISPONIBLE
            if first_level and level.pk == first_level.pk
            else ProgresoNivel.Estado.BLOQUEADO
        )
        progress, _ = ProgresoNivel.objects.get_or_create(
            jugador=user,
            nivel=level,
            defaults={"estado": initial_state},
        )
        return progress

    @staticmethod
    def _ensure_previous_level_completed(user, level):
        previous = Nivel.objects.filter(numero__lt=level.numero).order_by("-numero").first()
        if previous:
            previous_progress = ProgresoNivel.objects.filter(
                jugador=user,
                nivel=previous,
            ).first()
            if not previous_progress or previous_progress.estado != ProgresoNivel.Estado.COMPLETADO:
                raise ValidationError("Debes completar el nivel anterior antes de iniciar este nivel.")

    @staticmethod
    @transaction.atomic
    def start_level(user, level):
        progress = ProgressService.get_or_create_progress(user, level)
        progress = ProgresoNivel.objects.select_for_update().get(pk=progress.pk)
        ProgressService._ensure_previous_level_completed(user, level)
        if progress.estado == ProgresoNivel.Estado.COMPLETADO:
            return progress
        progress.estado = ProgresoNivel.Estado.EN_PROGRESO
        progress.fecha_inicio = progress.fecha_inicio or timezone.now()
        progress.save(update_fields=("estado", "fecha_inicio"))
        return progress

    @staticmethod
    def _existing_attempt(user, exercise, client_id):
        if not client_id:
            return None
        existing = Intento.objects.filter(pk=client_id).first()
        if not existing:
            return None
        if existing.jugador_id != user.pk:
            raise ValidationError("El identificador de intento ya pertenece a otro usuario.")
        if existing.ejercicio_id != exercise.pk:
            raise ValidationError("El identificador de intento ya fue utilizado para otro ejercicio.")
        existing.soles_ganados = 0
        return existing

    @staticmethod
    def _score(correct, total):
        if not total:
            return Decimal("0.00")
        return (Decimal(correct) * Decimal("100") / Decimal(total)).quantize(Decimal("0.01"))

    @staticmethod
    def _evaluate_exercise(exercise, data):
        if exercise.tipo == Ejercicio.Tipo.SELECCION:
            option = data["opcion_obj"]
            is_correct = option.es_correcta
            return {
                "puntuacion": Decimal("100.00") if is_correct else Decimal("0.00"),
                "es_correcto": is_correct,
                "completado": is_correct,
                "respuestas": {},
                "retroalimentacion": None if is_correct else (
                    option.explicacion_es or "Esa respuesta no es correcta. "
                    "Revisa la explicación e inténtalo de nuevo."
                ),
            }

        if exercise.tipo == Ejercicio.Tipo.TEXTO_ALTERNATIVO:
            answer = data["respuesta_texto"].strip()
            correct_option = next(
                (
                    option for option in exercise.opciones.all()
                    if option.es_correcta and option.texto.strip().casefold() == answer.casefold()
                ),
                None,
            )
            is_correct = correct_option is not None
            explanation = exercise.opciones.filter(
                es_correcta=True,
            ).exclude(explicacion_es="").values_list("explicacion_es",
                                                     flat=True).first()
            return {
                "puntuacion": Decimal("100.00") if is_correct else Decimal("0.00"),
                "es_correcto": is_correct,
                "completado": is_correct,
                "respuestas": {},
                "retroalimentacion": None if is_correct else (
                    explanation or "La respuesta no coincide. Inténtalo nuevamente."
                ),
            }

        if exercise.tipo == Ejercicio.Tipo.SOPA_DE_LETRAS:
            config = getattr(exercise, "sopa_letras", None)
            words = list(config.palabras.all()) if config else []
            if not words:
                raise ValidationError({"ejercicio": "La sopa de letras no tiene palabras configuradas."})
            answers = {item["palabra_id"]: item for item in data["palabras_encontradas"]}
            dynamic_matrix = data.get("matriz")
            if dynamic_matrix is not None:
                if (
                    len(dynamic_matrix) != config.filas
                    or any(len(row) != config.columnas for row in dynamic_matrix)
                ):
                    raise ValidationError({
                        "matriz": "La matriz enviada no coincide con las dimensiones de la sopa de letras.",
                    })
                normalized_matrix = [[cell.strip().upper() for cell in row] for row in dynamic_matrix]
                if any(
                    len(cell) != 1 or not ("A" <= cell <= "Z")
                    for row in normalized_matrix
                    for cell in row
                ):
                    raise ValidationError({
                        "matriz": "La matriz debe contener únicamente letras de la A a la Z.",
                    })
            else:
                normalized_matrix = None

            correct_count = 0
            incorrect_words = []
            for word in words:
                answer = answers.get(word.pk)
                if not answer:
                    incorrect_words.append(word)
                    continue
                if normalized_matrix is not None:
                    r0, c0 = answer["fila_inicio"], answer["columna_inicio"]
                    r1, c1 = answer["fila_fin"], answer["columna_fin"]
                    if not (
                        0 <= r0 < config.filas
                        and 0 <= r1 < config.filas
                        and 0 <= c0 < config.columnas
                        and 0 <= c1 < config.columnas
                    ):
                        incorrect_words.append(word)
                        continue
                    dr = r1 - r0
                    dc = c1 - c0
                    abs_r = abs(dr)
                    abs_c = abs(dc)
                    if dr != 0 and dc != 0 and abs_r != abs_c:
                        incorrect_words.append(word)
                        continue
                    steps = max(abs_r, abs_c)
                    step_r = 0 if dr == 0 else dr // abs_r
                    step_c = 0 if dc == 0 else dc // abs_c
                    formed = "".join(
                        normalized_matrix[r0 + i * step_r][c0 + i * step_c]
                        for i in range(steps + 1)
                    )
                    target_word = word.palabra.upper()
                    found = formed == target_word or formed[::-1] == target_word
                else:
                    direct = (
                        answer["fila_inicio"] == word.fila_inicio
                        and answer["columna_inicio"] == word.columna_inicio
                        and answer["fila_fin"] == word.fila_fin
                        and answer["columna_fin"] == word.columna_fin
                    )
                    reverse = (
                        answer["fila_inicio"] == word.fila_fin
                        and answer["columna_inicio"] == word.columna_fin
                        and answer["fila_fin"] == word.fila_inicio
                        and answer["columna_fin"] == word.columna_inicio
                    )
                    found = direct or reverse
                correct_count += int(found)
                if not found:
                    incorrect_words.append(word)
            is_correct = correct_count == len(words)
            return {
                "puntuacion": ProgressService._score(correct_count, len(words)),
                "es_correcto": is_correct,
                "completado": is_correct,
                "respuestas": {
                    "palabras_encontradas": [
                        {key: str(value) for key, value in item.items()}
                        for item in data["palabras_encontradas"]
                    ],
                },
                "retroalimentacion": None if is_correct else (
                    next((word.pista for word in incorrect_words if word.pista), "")
                    or "Aún quedan palabras por encontrar. Corrige las selecciones e inténtalo de nuevo."
                ),
            }

        if exercise.tipo == Ejercicio.Tipo.UNIR_CON_LINEAS:
            config = getattr(exercise, "unir_lineas", None)
            sentences = list(config.enunciados.select_related("solucion").all()) if config else []
            if not sentences:
                raise ValidationError({"ejercicio": "La actividad de unir no tiene enunciados configurados."})
            answers = {item["enunciado_union_id"]: item for item in data["respuestas_union"]}
            correct_count = 0
            incorrect_sentences = []
            for sentence in sentences:
                answer = answers.get(sentence.pk)
                if not answer or answer["personaje"] != sentence.solucion.personaje_id:
                    incorrect_sentences.append(sentence)
                    continue
                if sentence.solucion.pais_id is not None:
                    matched = answer.get("pais") == sentence.solucion.pais_id
                else:
                    matched = (
                        answer.get("ocupacion") == sentence.solucion.ocupacion_id
                        and answer.get("lugar") == sentence.solucion.lugar_id
                    )
                if matched:
                    correct_count += 1
                else:
                    incorrect_sentences.append(sentence)
            is_correct = correct_count == len(sentences)
            return {
                "puntuacion": ProgressService._score(correct_count, len(sentences)),
                "es_correcto": is_correct,
                "completado": is_correct,
                "respuestas": {
                    "respuestas_union": [
                        {key: str(value) for key, value in item.items()}
                        for item in data["respuestas_union"]
                    ],
                },
                "retroalimentacion": None if is_correct else (
                    next(
                        (
                            sentence.solucion.explicacion_es
                            for sentence in incorrect_sentences
                            if sentence.solucion.explicacion_es
                        ),
                        "",
                    )
                    or "Algunas relaciones no son correctas. Revísalas e inténtalo de nuevo."
                ),
            }

        if exercise.tipo == Ejercicio.Tipo.BUSCAR_OBJETOS:
            config = getattr(exercise, "busqueda_objetos", None)
            objects = list(config.objetos.all()) if config else []
            if not objects:
                raise ValidationError({"ejercicio": "La búsqueda no tiene objetos configurados."})
            answers = {item["objeto_id"]: item for item in data["objetos_encontrados"]}
            found_ids = []
            missed_objects = []
            for target in objects:
                answer = answers.get(target.pk)
                if not answer:
                    missed_objects.append(target)
                    continue
                if (
                    target.x <= answer["x"] <= target.x + target.ancho
                    and target.y <= answer["y"] <= target.y + target.alto
                ):
                    found_ids.append(target.pk)
                else:
                    missed_objects.append(target)
            complete = len(found_ids) == len(objects)
            return {
                "puntuacion": ProgressService._score(len(found_ids),
                                                     len(objects)),
                "es_correcto": complete,
                "completado": complete,
                "respuestas": {
                    "objetos_encontrados": [
                        {
                            "objeto_id": str(item["objeto_id"]),
                            "x": str(item["x"]),
                            "y": str(item["y"]),
                        }
                        for item in data["objetos_encontrados"]
                    ],
                },
                "objetos_validos": found_ids,
                "retroalimentacion": None if complete else (
                    next((target.pista for target in missed_objects if target.pista), "")
                    or "Aún quedan objetos por encontrar. Sigue buscando e inténtalo de nuevo."
                ),
            }

        raise ValidationError({"ejercicio": "Este tipo de ejercicio no admite este envío."})

    @staticmethod
    @transaction.atomic
    def _record_attempt(
        user,
        exercise,
        attempt_id,
        score,
        is_correct,
        completed,
        sync_status,
        answers=None,
        option=None,
        answer_text=None,
        oral_result=None,
        found_object_ids=None,
        feedback=None,
    ):
        existing = ProgressService._existing_attempt(user, exercise,
                                                     attempt_id)
        if existing:
            return existing, False

        progress = ProgressService.get_or_create_progress(user, exercise.nivel)
        progress = ProgresoNivel.objects.select_for_update().get(pk=progress.pk)
        if progress.estado == ProgresoNivel.Estado.BLOQUEADO:
            raise ValidationError("Este nivel todavía está bloqueado.")
        ProgressService._ensure_previous_level_completed(user, exercise.nivel)

        player_attempts = Intento.objects.filter(
            jugador=user,
            ejercicio__nivel=exercise.nivel,
        )
        if progress.fecha_reinicio:
            player_attempts = player_attempts.filter(fecha_hora__gt=progress.fecha_reinicio)
        previous_exercise_ids = set(
            Ejercicio.objects.filter(
                nivel=exercise.nivel,
                orden__lt=exercise.orden,
                obligatorio=True,
            ).values_list("pk", flat=True)
        )
        completed_previous_ids = set(
            player_attempts.filter(
                ejercicio_id__in=previous_exercise_ids,
                completado=True,
            ).values_list("ejercicio_id", flat=True)
        )
        pending_previous_ids = previous_exercise_ids - completed_previous_ids
        if pending_previous_ids:
            pending_labels = Ejercicio.objects.filter(
                pk__in=pending_previous_ids
            ).order_by("orden").values_list("enunciado", flat=True)
            raise ValidationError({
                "detail": (
                    "Completa primero el ejercicio obligatorio anterior: "
                    f"{', '.join(pending_labels)}."
                ),
            })
        attempt = Intento.objects.create(
            intento_id=attempt_id or uuid.uuid4(),
            jugador=user,
            ejercicio=exercise,
            tipo_intento=exercise.tipo,
            completado=completed,
            es_correcto=is_correct,
            puntuacion=score,
            respuestas=answers or {},
            estado_sincronizacion=sync_status,
        )
        if exercise.tipo == Ejercicio.Tipo.SELECCION:
            IntentoSeleccion.objects.create(
                intento=attempt,
                opcion=option,
                respuesta_correcta=is_correct,
            )
        elif exercise.tipo == Ejercicio.Tipo.TEXTO_ALTERNATIVO:
            IntentoTextoAlternativo.objects.create(
                intento=attempt,
                respuesta_texto=answer_text,
                validacion_textual=is_correct,
            )
        elif exercise.tipo == Ejercicio.Tipo.ORAL:
            oral = IntentoOral.objects.create(
                intento=attempt,
                ubicacion_audio=oral_result["ubicacion_audio"],
                transcripcion=oral_result["transcripcion"],
                aceptado=is_correct,
            )
            ResultadoVerificacionOral.objects.create(
                intento=oral,
                puntuacion=score,
                detalle_evaluacion=oral_result["detalle_evaluacion"],
                evaluacion_fonetica=False,
            )
        elif exercise.tipo == Ejercicio.Tipo.BUSCAR_OBJETOS:
            ObjetoEncontrado.objects.bulk_create(
                ObjetoEncontrado(intento=attempt, objeto_id=object_id)
                for object_id in found_object_ids or ()
            )
        if not is_correct:
            Retroalimentacion.objects.create(
                intento=attempt,
                tipo="INCORRECTA",
                mensaje_es=feedback or "La respuesta no es correcta. Revisa la explicación e inténtalo de nuevo.",
            )

        if progress.estado == ProgresoNivel.Estado.DISPONIBLE:
            progress.estado = ProgresoNivel.Estado.EN_PROGRESO
            progress.fecha_inicio = progress.fecha_inicio or timezone.now()
            progress.save(update_fields=("estado", "fecha_inicio"))

        soles_earned = 0
        if completed:
            avatar, _ = Avatar.objects.get_or_create(jugador=user)
            avatar = Avatar.objects.select_for_update().get(pk=avatar.pk)
            reward, reward_created = RecompensaEjercicio.objects.get_or_create(
                jugador=user,
                ejercicio=exercise,
                defaults={
                    "intento": attempt,
                    "monto_soles": exercise.recompensa_soles,
                },
            )
            if reward_created:
                avatar.soles += reward.monto_soles
                avatar.save(update_fields=("soles", "actualizado_en"))
                soles_earned = reward.monto_soles

        attempt.soles_ganados = soles_earned
        return attempt, True

    @staticmethod
    @transaction.atomic
    def submit_attempt(user, data, sync_status=Intento.EstadoSincronizacion.SINCRONIZADO):
        exercise = data["ejercicio_obj"]
        attempt_id = data.get("intento_id")
        existing = ProgressService._existing_attempt(user, exercise,
                                                     attempt_id)
        if existing:
            return existing, False

        if exercise.tipo == Ejercicio.Tipo.ORAL:
            raise ValidationError("Los ejercicios orales deben enviarse al endpoint de evaluación de voz.")

        result = ProgressService._evaluate_exercise(exercise, data)
        return ProgressService._record_attempt(
            user=user,
            exercise=exercise,
            attempt_id=attempt_id,
            score=result["puntuacion"],
            is_correct=result["es_correcto"],
            completed=result["completado"],
            sync_status=sync_status,
            answers=result["respuestas"],
            option=data.get("opcion_obj"),
            answer_text=data.get("respuesta_texto", ""),
            found_object_ids=result.get("objetos_validos"),
            feedback=result.get("retroalimentacion"),
        )

    @staticmethod
    @transaction.atomic
    def submit_oral_attempt(user, exercise, evaluation, transcription, audio_name, attempt_id=None):
        return ProgressService._record_attempt(
            user=user,
            exercise=exercise,
            attempt_id=attempt_id,
            score=evaluation["score"],
            is_correct=evaluation["score"] >= ORAL_PASSING_SCORE,
            completed=evaluation["score"] >= ORAL_PASSING_SCORE,
            sync_status=Intento.EstadoSincronizacion.SINCRONIZADO,
            oral_result={
                "ubicacion_audio": f"pending-storage/{audio_name}",
                "transcripcion": transcription,
                "detalle_evaluacion": "Comparación textual entre la transcripción y la frase esperada.",
            },
            feedback=(
                None
                if evaluation["score"] >= ORAL_PASSING_SCORE
                else "La evaluación no alcanzó el puntaje necesario. Escucha la frase e inténtalo nuevamente."
            ),
        )

    @staticmethod
    @transaction.atomic
    def reset_level(user, level):
        progress = ProgresoNivel.objects.select_for_update().filter(
            jugador=user,
            nivel=level,
        ).first()
        if not progress:
            raise NotFound("No hay progreso registrado para este nivel.")
        if progress.estado == ProgresoNivel.Estado.BLOQUEADO:
            raise ValidationError("No se puede reiniciar un nivel bloqueado.")

        attempts = Intento.objects.filter(
            jugador=user,
            ejercicio__nivel=level,
            ejercicio__obligatorio=True,
            completado=True,
        )
        if progress.fecha_reinicio:
            attempts = attempts.filter(fecha_hora__gt=progress.fecha_reinicio)
        completed_count = attempts.values("ejercicio_id").distinct().count()
        total_exercises = Ejercicio.objects.filter(nivel=level, obligatorio=True).count()
        best_scores = attempts.values("ejercicio_id").annotate(best_score=Max("puntuacion"))
        total_score = sum((row["best_score"] for row in best_scores), Decimal("0"))

        reset_record = ReinicioProgreso.objects.create(
            jugador=user,
            nivel=level,
            nivel_numero=level.numero,
            nivel_titulo=level.titulo,
            estado_anterior=progress.estado,
            ejercicios_completados=completed_count,
            ejercicios_totales=total_exercises,
            puntaje_acumulado=total_score,
        )
        progress.estado = ProgresoNivel.Estado.DISPONIBLE
        progress.fecha_inicio = None
        progress.fecha_finalizacion = None
        progress.fecha_reinicio = reset_record.fecha_reinicio
        progress.save(
            update_fields=("estado", "fecha_inicio", "fecha_finalizacion", "fecha_reinicio")
        )
        # Al reiniciar un nivel, los niveles posteriores vuelven a bloquearse hasta completarlo de nuevo.
        subsequent_progresses = list(
            ProgresoNivel.objects.select_for_update().filter(
                jugador=user,
                nivel__numero__gt=level.numero,
            )
        )
        if subsequent_progresses:
            ProgresoNivel.objects.filter(
                pk__in=[item.pk for item in subsequent_progresses],
            ).update(
                estado=ProgresoNivel.Estado.BLOQUEADO,
                fecha_inicio=None,
                fecha_finalizacion=None,
                fecha_reinicio=reset_record.fecha_reinicio,
            )
        return reset_record, progress

    @staticmethod
    @transaction.atomic
    def finalize_level(user, level):
        progress = ProgresoNivel.objects.select_for_update().filter(
            jugador=user,
            nivel=level,
        ).first()
        if not progress:
            raise NotFound("No hay progreso registrado para este nivel.")
        if progress.estado == ProgresoNivel.Estado.COMPLETADO:
            record = RegistroNivel.objects.filter(
                jugador=user,
                nivel=level,
            ).order_by("-fecha_finalizacion").first()
            if record:
                record.soles_ganados = 0
                return record
            raise ValidationError("El nivel figura como completado, pero no tiene un registro de finalización.")
        if progress.estado == ProgresoNivel.Estado.BLOQUEADO:
            raise ValidationError("Este nivel todavía está bloqueado.")
        ProgressService._ensure_previous_level_completed(user, level)

        exercise_ids = list(
            Ejercicio.objects.filter(nivel=level, obligatorio=True).values_list("pk", flat=True)
        )
        if not exercise_ids:
            raise ValidationError("No se puede completar un nivel sin ejercicios.")

        attempts = Intento.objects.filter(
            jugador=user,
            ejercicio_id__in=exercise_ids,
            completado=True,
        )
        if progress.fecha_reinicio:
            attempts = attempts.filter(fecha_hora__gt=progress.fecha_reinicio)
        completed_ids = set(attempts.values_list("ejercicio_id", flat=True).distinct())
        pending_ids = [str(exercise_id) for exercise_id in exercise_ids if exercise_id not in completed_ids]
        if pending_ids:
            pending_exercises = Ejercicio.objects.filter(
                pk__in=pending_ids
            ).order_by("orden").values_list("orden", "tipo", "enunciado")
            pending_labels = [
                f"{prompt or exercise_type} (orden {order})"
                for order, exercise_type, prompt in pending_exercises
            ]
            raise ValidationError({
                "ejercicios_pendientes": pending_ids,
                "detail": (
                    "Debes completar todos los ejercicios antes de finalizar el nivel. "
                    f"Pendientes: {', '.join(pending_labels)}."
                ),
            })

        best_scores = attempts.values("ejercicio_id").annotate(best_score=Max("puntuacion"))
        total_score = sum((row["best_score"] for row in best_scores), Decimal("0"))
        correct_count = attempts.filter(es_correcto=True).values("ejercicio_id").distinct().count()
        failed_attempts = Intento.objects.filter(
            jugador=user,
            ejercicio_id__in=exercise_ids,
            es_correcto=False,
        )
        if progress.fecha_reinicio:
            failed_attempts = failed_attempts.filter(fecha_hora__gt=progress.fecha_reinicio)
        level_reward = 0 if RegistroNivel.objects.filter(
            jugador=user,
            nivel=level,
        ).exists() else 100
        record = RegistroNivel.objects.create(
            jugador=user,
            nivel=level,
            puntaje_total=total_score,
            cantidad_aciertos=correct_count,
            cantidad_errores=failed_attempts.count(),
            soles_ganados=level_reward,
        )
        if level_reward:
            avatar, _ = Avatar.objects.get_or_create(jugador=user)
            avatar = Avatar.objects.select_for_update().get(pk=avatar.pk)
            avatar.soles += level_reward
            avatar.save(update_fields=("soles", "actualizado_en"))

        cosmetic = Elemento.objects.filter(recurso_visual="head_chullo_dorado").first()
        if cosmetic:
            avatar, _ = Avatar.objects.get_or_create(jugador=user)
            owned_cosmetic, _ = AvatarElemento.objects.get_or_create(
                avatar=avatar,
                elemento_id=cosmetic,
                defaults={
                    "nombre": cosmetic.nombre,
                    "categoria": cosmetic.categoria,
                },
            )
            AvatarElemento.objects.filter(
                avatar=avatar,
                categoria=cosmetic.categoria,
                equipado=True,
            ).exclude(pk=owned_cosmetic.pk).update(equipado=False)
            if not owned_cosmetic.equipado:
                owned_cosmetic.equipado = True
                owned_cosmetic.save(update_fields=("equipado",))

        progress.estado = ProgresoNivel.Estado.COMPLETADO
        progress.fecha_finalizacion = timezone.now()
        progress.save(update_fields=("estado", "fecha_finalizacion"))

        next_level = Nivel.objects.filter(numero__gt=level.numero).order_by("numero").first()
        if next_level:
            next_progress = ProgressService.get_or_create_progress(user,
                                                                   next_level)
            if next_progress.estado == ProgresoNivel.Estado.BLOQUEADO:
                next_progress.estado = ProgresoNivel.Estado.DISPONIBLE
                next_progress.save(update_fields=("estado",))
        return record
