from rest_framework import serializers
from .models import User


class RegistroSerializer(serializers.ModelSerializer):

    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User

        fields = [
            "jugador_id",
            "nombre",
            "email",
            "password",
            "fecha_registro"
        ]

        read_only_fields = [
            "jugador_id",
            "fecha_registro"
        ]

    def create(self, validated_data):

        password = validated_data.pop("password")

        user = User.objects.create_user(
            password=password,
            **validated_data
        )

        return user


class PerfilSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("jugador_id", "nombre", "email", "fecha_registro")
        read_only_fields = fields