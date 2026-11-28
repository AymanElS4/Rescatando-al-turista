import uuid

from django.conf import settings
from django.db import models


class Avatar(models.Model):
    avatar_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    jugador = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="avatar",
    )
    soles = models.PositiveIntegerField(default=0)
    actualizado_en = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Avatar de {self.jugador.email}"


class Tienda(models.Model):
    tienda_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nombre = models.CharField(max_length=100)
    descripcion = models.TextField(blank=True)

    def __str__(self):
        return self.nombre


class Elemento(models.Model):
    elemento_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tienda = models.ForeignKey(
        Tienda,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="elementos",
    )
    nombre = models.CharField(max_length=80, blank=True)
    categoria = models.CharField(max_length=40, blank=True)
    recurso_visual = models.CharField(max_length=255)
    precio_soles = models.PositiveIntegerField(default=50)

    def __str__(self):
        return self.nombre or self.recurso_visual


class AvatarElemento(models.Model):
    avatar_elemento_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    avatar = models.ForeignKey(Avatar, on_delete=models.CASCADE, related_name="elementos")
    elemento_id = models.ForeignKey(Elemento, on_delete=models.CASCADE, related_name="recurso")
    fecha_seleccion = models.DateTimeField(auto_now_add=True)
    nombre = models.CharField(max_length=80)
    categoria = models.CharField(max_length=40)
    equipado = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=("avatar", "elemento_id"), name="unique_avatar_elemento"),
        ]

    def __str__(self):
        return f"{self.avatar} - {self.nombre}"


class Insignia(models.Model):
    insignia_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nombre = models.CharField(max_length=80)
    descripcion = models.TextField(blank=True)
    recurso_visual = models.CharField(max_length=255)

    def __str__(self):
        return self.nombre


class RegistroInsignia(models.Model):
    jugador = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="insignias_obtenidas")
    insignia = models.ForeignKey(Insignia, on_delete=models.PROTECT, related_name="registros")
    fecha_obtencion = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=("jugador", "insignia"), name="unique_jugador_insignia"),
        ]