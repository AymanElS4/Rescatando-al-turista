from django.db import transaction
from rest_framework.exceptions import APIException, ValidationError
from apps.content.models import Nivel
from apps.progress.models import Intento
from apps.progress.services import ProgressService
from .models import LoteSincronizacion

class SyncService:
    @staticmethod
    @transaction.atomic
    def sync_attempts(user, batch_key, attempts_data):
        existing_batch = LoteSincronizacion.objects.filter(jugador=user, clave_idempotencia=batch_key).first()
        if existing_batch:
            return existing_batch, False

        results = []
        processed = 0
        for data in attempts_data:
            try:
                # Cada intento se procesa en un savepoint para permitir que otros sí se sincronicen.
                with transaction.atomic():
                    attempt, created = ProgressService.submit_attempt(
                        user, data, sync_status=Intento.EstadoSincronizacion.SINCRONIZADO
                    )
                results.append({"intento_id": str(attempt.intento_id), "estado": "sincronizado", "nuevo": created})
                processed += 1
            except APIException as exc:
                detail = getattr(exc, "detail", str(exc))
                results.append({"intento_id": str(data.get("intento_id", "")), "estado": "error", "detalle": detail})

        batch = LoteSincronizacion.objects.create(
            jugador=user,
            clave_idempotencia=batch_key,
            cantidad_recibida=len(attempts_data),
            cantidad_procesada=processed,
            resultado={"intentos": results},
        )
        return batch, True

    @staticmethod
    def offline_package(nivel_id):
        try:
            return Nivel.objects.prefetch_related(
                "ejercicios__opciones",
                "ejercicios__audios",
                "ejercicios__sopa_letras__palabras",
                "ejercicios__unir_lineas__elementos",
                "ejercicios__unir_lineas__enunciados__audio",
                "ejercicios__unir_lineas__enunciados__solucion",
                "ejercicios__busqueda_objetos__objetos",
            ).get(nivel_id=nivel_id)
        except Nivel.DoesNotExist:
            raise ValidationError("El nivel no existe.")