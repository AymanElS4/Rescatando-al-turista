from django.db import transaction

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


class OpcionCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Opcion
        fields = ("texto", "es_correcta", "explicacion_es")


class AudioMaterialCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AudioMaterial
        fields = ("ruta_recurso", "formato", "duracion_segundos", "idioma")


class EjercicioCreateSerializer(serializers.ModelSerializer):
    opciones = OpcionCreateSerializer(many=True, required=False)
    audios = AudioMaterialCreateSerializer(many=True, required=False)

    class Meta:
        model = Ejercicio
        fields = (
            "ejercicio_id",
            "nivel",
            "tipo",
            "orden",
            "enunciado",
            "instruccion",
            "obligatorio",
            "idioma",
            "opciones",
            "audios",
        )
        read_only_fields = ("ejercicio_id",)

    @transaction.atomic
    def create(self, validated_data):
        opciones = validated_data.pop("opciones", [])
        audios = validated_data.pop("audios", [])
        ejercicio = Ejercicio.objects.create(**validated_data)

        for opcion in opciones:
            Opcion.objects.create(ejercicio=ejercicio, **opcion)
        for audio in audios:
            AudioMaterial.objects.create(ejercicio=ejercicio, **audio)

        return ejercicio


class NivelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Nivel
        fields = ("nivel_id", "numero", "titulo", "descripcion")


class NivelDetailSerializer(NivelSerializer):
    ejercicios = EjercicioSerializer(many=True, read_only=True)

    class Meta(NivelSerializer.Meta):
        fields = NivelSerializer.Meta.fields + ("ejercicios",)