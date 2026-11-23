import uuid
from django.db import models
from django.conf import settings


class EventoJugador(models.Model):
    class Tipo(models.TextChoices):
        SESION_INICIADA = "SESION_INICIADA", "Sesión iniciada"
        NIVEL_INICIADO = "NIVEL_INICIADO", "Nivel iniciado"
        EJERCICIO_INICIADO = "EJERCICIO_INICIADO", "Ejercicio iniciado"
        AVATAR_PERSONALIZADO = "AVATAR_PERSONALIZADO", "Avatar personalizado"
        OTRO = "OTRO", "Otro"

    evento_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    jugador = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="eventos")
    tipo = models.CharField(max_length=30, choices=Tipo.choices)
    datos = models.JSONField(default=dict, blank=True)
    fecha_cliente = models.DateTimeField(null=True, blank=True)
    recibido_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-recibido_en",)

    def __str__(self):
        return f"{self.jugador} - {self.tipo}"