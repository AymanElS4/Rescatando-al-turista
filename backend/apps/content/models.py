import uuid
#from django.contrib.postgres.fields import ArrayField, tal vez revisar posteriormente
from django.db import models


class Nivel(models.Model):
    nivel_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    numero = models.SmallIntegerField(unique=True)
    titulo = models.CharField(max_length=120)
    descripcion = models.TextField(blank=True)

    class Meta:
        ordering = ("numero",)

    def __str__(self):
        return f"Nivel {self.numero}: {self.titulo}"


class Ejercicio(models.Model):
    class Tipo(models.TextChoices):
        SELECCION = "SELECCION", "Selección"
        TEXTO_ALTERNATIVO = "TEXTO_ALTERNATIVO", "Texto alternativo"
        ORAL = "ORAL", "Oral"
        SOPA_DE_LETRAS = "SOPA_DE_LETRAS", "Sopa de letras"
        UNIR_CON_LINEAS = "UNIR_CON_LINEAS", "Unir con lineas"

    ejercicio_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nivel = models.ForeignKey(Nivel, on_delete=models.CASCADE, related_name="ejercicios")
    tipo = models.CharField(max_length=30, choices=Tipo.choices)
    orden = models.SmallIntegerField()
    enunciado = models.TextField()
    instruccion = models.TextField(blank=True)
    obligatorio = models.BooleanField(default=True)
    contenido = models.JSONField(default=list)
    idioma = models.CharField(max_length=10, default="es")

    class Meta:
        ordering = ("orden",)
        constraints = [
            models.UniqueConstraint(fields=("nivel", "orden"), name="unique_ejercicio_nivel_orden"),
        ]

    def __str__(self):
        return f"{self.nivel} - {self.orden}"


class Opcion(models.Model):
    opcion_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ejercicio = models.ForeignKey(Ejercicio, on_delete=models.CASCADE, related_name="opciones")
    texto = models.TextField()
    es_correcta = models.BooleanField(default=False)
    explicacion_es = models.TextField(blank=True)

    def __str__(self):
        return self.texto[:80]


class AudioMaterial(models.Model):
    audio_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ejercicio = models.ForeignKey(Ejercicio, on_delete=models.CASCADE, related_name="audios")
    ruta_recurso = models.CharField(max_length=255)
    formato = models.CharField(max_length=20)
    duracion_segundos = models.DecimalField(max_digits=7, decimal_places=2)
    idioma = models.CharField(max_length=10, default="es")

class SopadeLetras(models.Model):
    sopa_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False )
    matriz = models.JSONField(default=list)
    palabras_clave= models.JSONField(default=list)


class UnirconLineas(models.Model):
    unir_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable = False)
    patron = models.JSONField(default=list)
