import uuid
from django.db import models
from django.conf import settings


class LoteSincronizacion(models.Model):
    lote_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    jugador = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="lotes_sincronizacion")
    clave_idempotencia = models.UUIDField()
    cantidad_recibida = models.PositiveIntegerField(default=0)
    cantidad_procesada = models.PositiveIntegerField(default=0)
    resultado = models.JSONField(default=dict, blank=True)
    recibido_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("jugador", "clave_idempotencia"), name="unique_lote_sync_por_jugador")]
        ordering = ("-recibido_en",)

    def __str__(self):
        return f"Lote {self.clave_idempotencia} - {self.jugador}"