import uuid
from django.conf import settings
from django.db import models
from django.core.validators import MinValueValidator
from apps.content.models import Ejercicio, Opcion, ObjetoBuscable


class RegistroNivel(models.Model):
    registro_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    jugador = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="registros_nivel")
    nivel = models.ForeignKey("content.Nivel", on_delete=models.PROTECT, related_name="registros")
    fecha_finalizacion = models.DateTimeField(auto_now_add=True)
    puntaje_total = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    cantidad_aciertos = models.PositiveIntegerField(default=0)
    cantidad_errores = models.PositiveIntegerField(default=0)
    soles_ganados = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"Registro de {self.jugador} - {self.nivel}"


class ProgresoNivel(models.Model):
    class Estado(models.TextChoices):
        BLOQUEADO = "BLOQUEADO", "Bloqueado"
        DISPONIBLE = "DISPONIBLE", "Disponible"
        EN_PROGRESO = "EN_PROGRESO", "En progreso"
        COMPLETADO = "COMPLETADO", "Completado"

    progreso_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    jugador = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="progresos_nivel")
    nivel = models.ForeignKey("content.Nivel", on_delete=models.PROTECT, related_name="progresos")
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.BLOQUEADO)
    fecha_inicio = models.DateTimeField(null=True, blank=True)
    fecha_finalizacion = models.DateTimeField(null=True, blank=True)
    fecha_reinicio = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=("jugador", "nivel"), name="unique_progreso_jugador_nivel"),
        ]

    def __str__(self):
        return f"{self.jugador} - {self.nivel}: {self.estado}"


class ReinicioProgreso(models.Model):
    reinicio_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    jugador = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reinicios_progreso",
    )
    nivel = models.ForeignKey(
        "content.Nivel",
        on_delete=models.PROTECT,
        related_name="reinicios_progreso",
    )
    nivel_numero = models.SmallIntegerField()
    nivel_titulo = models.CharField(max_length=120)
    estado_anterior = models.CharField(max_length=20, choices=ProgresoNivel.Estado.choices)
    ejercicios_completados = models.PositiveSmallIntegerField(default=0)
    ejercicios_totales = models.PositiveSmallIntegerField(default=0)
    puntaje_acumulado = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    fecha_reinicio = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-fecha_reinicio",)

    def __str__(self):
        return f"Reinicio de {self.jugador} - Nivel {self.nivel_numero}"


class Intento(models.Model):
    class EstadoSincronizacion(models.TextChoices):
        PENDIENTE = "PENDIENTE", "Pendiente"
        SINCRONIZADO = "SINCRONIZADO", "Sincronizado"
        ERROR = "ERROR", "Error"

    intento_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    jugador = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="intentos")
    ejercicio = models.ForeignKey(Ejercicio, on_delete=models.PROTECT, related_name="intentos")
    tipo_intento = models.CharField(max_length=30)
    fecha_hora = models.DateTimeField(auto_now_add=True)
    completado = models.BooleanField(default=False)
    es_correcto = models.BooleanField(default=False)
    puntuacion = models.DecimalField(max_digits=6, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    respuestas = models.JSONField(default=dict, blank=True)
    estado_sincronizacion = models.CharField(
        max_length=20,
        choices=EstadoSincronizacion.choices,
        default=EstadoSincronizacion.PENDIENTE,
    )

    def __str__(self):
        return f"Intento {self.intento_id}"


class RecompensaEjercicio(models.Model):
    recompensa_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    jugador = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="recompensas_ejercicio",
    )
    ejercicio = models.ForeignKey(
        Ejercicio,
        on_delete=models.PROTECT,
        related_name="recompensas",
    )
    intento = models.OneToOneField(
        Intento,
        on_delete=models.PROTECT,
        related_name="recompensa",
    )
    monto_soles = models.PositiveIntegerField()
    fecha_obtencion = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("jugador", "ejercicio"),
                name="unique_recompensa_jugador_ejercicio",
            ),
        ]


class IntentoSeleccion(models.Model):
    intento = models.OneToOneField(Intento, primary_key=True, on_delete=models.CASCADE, related_name="seleccion")
    opcion = models.ForeignKey(Opcion, on_delete=models.PROTECT, related_name="intentos_seleccion")
    respuesta_correcta = models.BooleanField(default=False)


class IntentoTextoAlternativo(models.Model):
    intento = models.OneToOneField(Intento, primary_key=True, on_delete=models.CASCADE, related_name="texto_alternativo")
    respuesta_texto = models.TextField()
    validacion_textual = models.BooleanField(default=False)


class IntentoOral(models.Model):
    intento = models.OneToOneField(Intento, primary_key=True, on_delete=models.CASCADE, related_name="oral")
    ubicacion_audio = models.CharField(max_length=255)
    transcripcion = models.TextField(blank=True)
    aceptado = models.BooleanField(default=False)


class ResultadoVerificacionOral(models.Model):
    resultado_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    intento = models.OneToOneField(
        IntentoOral,
        on_delete=models.CASCADE,
        related_name="resultado_verificacion",
    )
    puntuacion = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    detalle_evaluacion = models.TextField(blank=True)
    evaluacion_fonetica = models.BooleanField(default=False)


class Retroalimentacion(models.Model):
    retroalimentacion_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    intento = models.ForeignKey(Intento, on_delete=models.CASCADE, related_name="retroalimentaciones")
    tipo = models.CharField(max_length=20)
    mensaje_es = models.TextField()
    explicacion = models.TextField(blank=True)


class ObjetoEncontrado(models.Model):

    registro_id = models.UUIDField(primary_key=True, default=uuid.uuid4,
                                   editable=False)
    intento = models.ForeignKey("progress.Intento",
                                on_delete=models.CASCADE,
                                related_name="objetos_encontrados")
    objeto = models.ForeignKey("content.ObjetoBuscable",
                               on_delete=models.CASCADE,
                               related_name="registros_encontrado")
    fecha_encontrado = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("intento", "objeto"),
                name="uq_progress_objeto_encontrado_intento"
            )
        ]
