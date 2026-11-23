from rest_framework import serializers
from apps.content.models import Nivel
from apps.content.serializers import EjercicioSerializer
from apps.progress.serializers import IntentoCreateSerializer

class SyncAttemptItemSerializer(IntentoCreateSerializer):
    intento_id = serializers.UUIDField(required=True)

class SyncBatchInputSerializer(serializers.Serializer):
    clave_idempotencia = serializers.UUIDField()
    intentos = SyncAttemptItemSerializer(many=True, allow_empty=True)

class OfflinePackageSerializer(serializers.ModelSerializer):
    ejercicios = EjercicioSerializer(many=True, read_only=True)

    class Meta:
        model = Nivel
        fields = ("nivel_id", "numero", "titulo", "descripcion", "ejercicios")