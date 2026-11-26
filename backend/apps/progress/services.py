import uuid
from decimal import Decimal

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone
from rest_framework.exceptions import NotFound, ValidationError

from apps.avatars.models import Avatar
from apps.content.models import Ejercicio, Nivel

from .models import (
    Intento,
    IntentoSeleccion,
    IntentoTextoAlternativo,
    ProgresoNivel,
    RecompensaEjercicio,
    RegistroNivel,
)


class ProgressService:
    @staticmethod
    def get_or_create_progress(user, level):
        initial_state = (
            ProgresoNivel.Estado.DISPONIBLE
            if level.numero == Nivel.objects.order_by("numero").first().numero
            else ProgresoNivel.Estado.BLOQUEADO
        )
        obj, _ = ProgresoNivel.objects.get_or_create(
            jugador=user,
            nivel=level,
            defaults={"estado": initial_state},
        )
        return obj

    @staticmethod
    @transaction.atomic
    def start_level(user, level):
        progress = ProgressService.get_or_create_progress(user, level)
        if progress.estado == ProgresoNivel.Estado.BLOQUEADO:
            previous = Nivel.objects.filter(numero__lt=level.numero).order_by("-numero").first()
            if previous:
                previous_progress = ProgresoNivel.objects.filter(jugador=user, nivel=previous).first()
                if not previous_progress or previous_progress.estado != ProgresoNivel.Estado.COMPLETADO:
                    raise ValidationError("Debes completar el nivel anterior antes de iniciar este nivel.")
        if progress.estado == ProgresoNivel.Estado.COMPLETADO:
            return progress
        progress.estado = ProgresoNivel.Estado.EN_PROGRESO
        progress.fecha_inicio = progress.fecha_inicio or timezone.now()
        progress.save(update_fields=("estado", "fecha_inicio"))
        return progress

    @staticmethod
    @transaction.atomic
    def submit_attempt(user, data, sync_status=Intento.EstadoSincronizacion.SINCRONIZADO):
        exercise = data["ejercicio_obj"]
        client_id = data.get("intento_id") or uuid.uuid4()
        existing = Intento.objects.filter(pk=client_id).first()
        if existing:
            if existing.jugador_id != user.pk:
                raise ValidationError("El identificador de intento ya pertenece a otro usuario.")
            if existing.ejercicio_id != exercise.pk:
                raise ValidationError("El identificador de intento ya fue utilizado para otro ejercicio.")
            return existing, False

        progress = ProgressService.get_or_create_progress(user, exercise.nivel)
        if progress.estado == ProgresoNivel.Estado.BLOQUEADO:
            raise ValidationError("Este nivel todavía está bloqueado.")

        option = data.get("opcion_obj")
        if exercise.tipo == Ejercicio.Tipo.SELECCION:
            is_correct = bool(option and option.es_correcta)
            score = Decimal("100.00") if is_correct else Decimal("0.00")
        elif exercise.tipo == Ejercicio.Tipo.TEXTO_ALTERNATIVO:
            answer = data.get("respuesta_texto", "").strip()
            is_correct = any(
                option.es_correcta and option.texto.strip().casefold() == answer.casefold()
                for option in exercise.opciones.all()
            )
            score = Decimal("100.00") if is_correct else Decimal("0.00")
        else:
            raise ValidationError("Los ejercicios orales deben enviarse al endpoint de evaluación de voz.")

        attempt = Intento.objects.create(
            intento_id=client_id,
            jugador=user,
            ejercicio=exercise,
            tipo_intento=exercise.tipo,
            completado=True,
            puntuacion=score,
            estado_sincronizacion=sync_status,
        )
        if exercise.tipo == Ejercicio.Tipo.SELECCION:
            IntentoSeleccion.objects.create(
                intento=attempt,
                opcion=option,
                respuesta_correcta=is_correct,
            )
        else:
            IntentoTextoAlternativo.objects.create(
                intento=attempt,
                respuesta_texto=data.get("respuesta_texto", ""),
                validacion_textual=is_correct,
            )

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
        attempt.soles_ganados = reward.monto_soles if reward_created else 0

        if progress.estado == ProgresoNivel.Estado.DISPONIBLE:
            progress.estado = ProgresoNivel.Estado.EN_PROGRESO
            progress.fecha_inicio = progress.fecha_inicio or timezone.now()
            progress.save(update_fields=("estado", "fecha_inicio"))
        return attempt, True

    @staticmethod
    @transaction.atomic
    def finalize_level(user, level):
        progress = ProgresoNivel.objects.filter(jugador=user, nivel=level).first()
        if not progress:
            raise NotFound("No hay progreso registrado para este nivel.")
        exercises = Ejercicio.objects.filter(nivel=level)
        attempts = Intento.objects.filter(jugador=user, ejercicio__in=exercises)
        total_score = attempts.aggregate(total=Sum("puntuacion"))["total"] or Decimal("0")
        record = RegistroNivel.objects.create(
            jugador=user,
            nivel=level,
            puntaje_total=total_score,
            cantidad_aciertos=attempts.filter(seleccion__respuesta_correcta=True).count()
            + attempts.filter(texto_alternativo__validacion_textual=True).count()
            + attempts.filter(oral__aceptado=True).count(),
            cantidad_errores=attempts.count()
            - (
                attempts.filter(seleccion__respuesta_correcta=True).count()
                + attempts.filter(texto_alternativo__validacion_textual=True).count()
                + attempts.filter(oral__aceptado=True).count()
            ),
        )
        progress.estado = ProgresoNivel.Estado.COMPLETADO
        progress.fecha_finalizacion = timezone.now()
        progress.save(update_fields=("estado", "fecha_finalizacion"))

        next_level = Nivel.objects.filter(numero__gt=level.numero).order_by("numero").first()
        if next_level:
            next_progress = ProgressService.get_or_create_progress(user, next_level)
            if next_progress.estado == ProgresoNivel.Estado.BLOQUEADO:
                next_progress.estado = ProgresoNivel.Estado.DISPONIBLE
                next_progress.save(update_fields=("estado",))
        return record
