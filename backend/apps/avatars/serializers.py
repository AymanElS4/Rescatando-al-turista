from django.db import transaction
from rest_framework import serializers

from .models import Avatar, AvatarElemento, Elemento, Insignia, RegistroInsignia, Tienda


class AvatarElementoSerializer(serializers.ModelSerializer):
    recurso_visual = serializers.CharField(
        source="elemento_id.recurso_visual",
        read_only=True,
    )

    class Meta:
        model = AvatarElemento
        fields = ("avatar_elemento_id", "elemento_id", "fecha_seleccion", "nombre", "categoria", "equipado", "recurso_visual")
        read_only_fields = fields


class AvatarElementoUpdateSerializer(serializers.ModelSerializer):
    recurso_visual = serializers.CharField(
        source="elemento_id.recurso_visual",
        read_only=True,
    )

    class Meta:
        model = AvatarElemento
        fields = (
            "avatar_elemento_id",
            "elemento_id",
            "fecha_seleccion",
            "nombre",
            "categoria",
            "equipado",
            "recurso_visual",
        )
        read_only_fields = ("avatar_elemento_id", "elemento_id", "fecha_seleccion")

    @transaction.atomic
    def update(self, instance, validated_data):
        if validated_data.get("equipado"):
            AvatarElemento.objects.filter(
                avatar=instance.avatar,
                categoria=instance.categoria,
                equipado=True,
            ).exclude(pk=instance.pk).update(equipado=False)
        return super().update(instance, validated_data)


class AvatarSerializer(serializers.ModelSerializer):
    elementos = AvatarElementoSerializer(many=True, read_only=True)

    class Meta:
        model = Avatar
        fields = ("avatar_id", "soles", "actualizado_en", "elementos")
        read_only_fields = fields


class ElementoTiendaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Elemento
        fields = ("elemento_id", "nombre", "categoria", "recurso_visual", "precio_soles")
        read_only_fields = fields


class TiendaSerializer(serializers.ModelSerializer):
    elementos = ElementoTiendaSerializer(many=True, read_only=True)

    class Meta:
        model = Tienda
        fields = ("tienda_id", "nombre", "descripcion", "elementos")
        read_only_fields = fields


class InsigniaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Insignia
        fields = ("insignia_id", "nombre", "descripcion", "recurso_visual")


class RegistroInsigniaSerializer(serializers.ModelSerializer):
    insignia_detalle = InsigniaSerializer(source="insignia", read_only=True)

    class Meta:
        model = RegistroInsignia
        fields = ("insignia", "insignia_detalle", "fecha_obtencion")
        read_only_fields = fields
