from django.db.models import Avg, Count, Sum

from apps.progress.models import Intento, ProgresoNivel

class AnalyticsService:
    @staticmethod
    def dashboard(user):
        attempts = Intento.objects.filter(jugador=user)
        completed_progress = ProgresoNivel.objects.filter(jugador=user, estado=ProgresoNivel.Estado.COMPLETADO)
        attempt_stats = attempts.aggregate(
            total=Count("intento_id"),
            promedio=Avg("puntuacion"),
            puntos=Sum("puntuacion"),
        )
        return {
            "intentos_totales": attempt_stats["total"] or 0,
            "promedio_puntuacion": round(float(attempt_stats["promedio"] or 0), 2),
            "puntos_totales": round(float(attempt_stats["puntos"] or 0), 2),
            "niveles_completados": completed_progress.count(),
            "evaluaciones_orales": Intento.objects.filter(jugador=user, tipo_intento="ORAL").count(),
        }