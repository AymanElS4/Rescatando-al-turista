from rest_framework import serializers

from .models import Avatar, AvatarElemento, Insignia, RegistroInsignia


class AvatarElementoSerializer(serializers.ModelSerializer):
    class Meta:
        model = AvatarElemento
        fields = ("avatar_elemento_id", "elemento_id", "fecha_seleccion", "nombre", "categoria", "recurso_visual")
        read_only_fields = fields


class AvatarElementoUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AvatarElemento
        fields = (
            "avatar_elemento_id",
            "elemento_id",
            "fecha_seleccion",
            "nombre",
            "categoria",
            "recurso_visual",
        )
        read_only_fields = ("avatar_elemento_id", "elemento_id", "fecha_seleccion")


class AvatarSerializer(serializers.ModelSerializer):
    elementos = AvatarElementoSerializer(many=True, read_only=True)

    class Meta:
        model = Avatar
        fields = ("avatar_id", "actualizado_en", "elementos")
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
