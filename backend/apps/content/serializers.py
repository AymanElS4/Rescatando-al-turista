from rest_framework import serializers

from .models import AudioMaterial, Ejercicio, Nivel, Opcion


class OpcionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Opcion
        fields = ("opcion_id", "texto", "explicacion_es")
        extra_kwargs = {"explicacion_es": {"read_only": True}}


class AudioMaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = AudioMaterial
        fields = ("audio_id", "ruta_recurso", "formato", "duracion_segundos", "idioma")


class EjercicioSerializer(serializers.ModelSerializer):
    opciones = OpcionSerializer(many=True, read_only=True)
    audios = AudioMaterialSerializer(many=True, read_only=True)

    class Meta:
        model = Ejercicio
        fields = (
            "ejercicio_id",
            "tipo",
            "orden",
            "enunciado",
            "instruccion",
            "obligatorio",
            "idioma",
            "opciones",
            "audios",
        )


class NivelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Nivel
        fields = ("nivel_id", "numero", "titulo", "descripcion")


class NivelDetailSerializer(NivelSerializer):
    ejercicios = EjercicioSerializer(many=True, read_only=True)

    class Meta(NivelSerializer.Meta):
        fields = NivelSerializer.Meta.fields + ("ejercicios",)