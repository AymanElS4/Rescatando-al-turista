from rest_framework import serializers
from apps.content.models import Ejercicio


class AudioEvaluationInputSerializer(serializers.Serializer):
    ejercicio = serializers.UUIDField()
    intento_id = serializers.UUIDField(required=False)
    audio = serializers.FileField()

    def validate(self, attrs):
        try:
            exercise = Ejercicio.objects.get(ejercicio_id=attrs["ejercicio"], tipo=Ejercicio.Tipo.ORAL)
        except Ejercicio.DoesNotExist:
            raise serializers.ValidationError({"ejercicio": "El ejercicio oral no existe o no está activo."})
        file = attrs["audio"]
        if file.size > 15 * 1024 * 1024:
            raise serializers.ValidationError({"audio": "El audio supera el límite de 15 MB."})
        attrs["ejercicio_obj"] = exercise
        return attrs
