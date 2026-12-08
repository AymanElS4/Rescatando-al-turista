from django.db import transaction

from rest_framework import serializers
from rest_framework.exceptions import APIException

from .models import AudioMaterial, Ejercicio, Nivel, Opcion
from .activity_serializers import (
    BusquedaObjetosJugadorSerializer,
    SopaDeLetrasJugadorSerializer,
    UnirConLineasJugadorSerializer,
)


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
    sopa_letras = SopaDeLetrasJugadorSerializer(read_only=True)
    unir_lineas = UnirConLineasJugadorSerializer(read_only=True)
    busqueda_objetos = BusquedaObjetosJugadorSerializer(read_only=True)

    class Meta:
        model = Ejercicio
        fields = (
            "ejercicio_id",
            "tipo",
            "orden",
            "enunciado",
            "frases_objetivo",
            "recompensa_soles",
            "instruccion",
            "obligatorio",
            "contenido",
            "idioma",
            "introduccion_titulo",
            "introduccion_contenido",
            "objetivo_aprendizaje",
            "introduccion_recurso_visual",
            "opciones",
            "audios",
            "sopa_letras",
            "unir_lineas",
            "busqueda_objetos",
        )


class OpcionCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Opcion
        fields = ("opcion_id", "texto", "es_correcta", "explicacion_es")
        read_only_fields = ("opcion_id",)


class AudioMaterialCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AudioMaterial
        fields = ("audio_id", "ruta_recurso", "formato", "duracion_segundos", "idioma")
        read_only_fields = ("audio_id",)


class EjercicioCreateSerializer(serializers.ModelSerializer):
    opciones = OpcionCreateSerializer(many=True, required=False)
    audios = AudioMaterialCreateSerializer(many=True, required=False)
    frases_objetivo = serializers.ListField(
        child=serializers.CharField(allow_blank=False),
        required=False,
    )

    class Meta:
        model = Ejercicio
        fields = (
            "ejercicio_id",
            "nivel",
            "tipo",
            "orden",
            "enunciado",
            "frases_objetivo",
            "recompensa_soles",
            "instruccion",
            "obligatorio",
            "contenido",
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


class ExerciseHasAttempts(APIException):
    status_code = 409
    default_detail = "No se puede editar ni eliminar un ejercicio que ya tiene intentos registrados."
    default_code = "exercise_has_attempts"


class OpcionUpdateSerializer(serializers.Serializer):
    opcion_id = serializers.UUIDField(required=False)
    texto = serializers.CharField(required=False)
    es_correcta = serializers.BooleanField(required=False)
    explicacion_es = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        if "opcion_id" not in attrs and "texto" not in attrs:
            raise serializers.ValidationError(
                "Para crear una opción, el campo texto es obligatorio."
            )
        if "opcion_id" in attrs and len(attrs) == 1:
            raise serializers.ValidationError(
                "Indica al menos un campo para actualizar la opción."
            )
        return attrs


class AudioMaterialUpdateSerializer(serializers.Serializer):
    audio_id = serializers.UUIDField(required=False)
    ruta_recurso = serializers.CharField(required=False, max_length=255)
    formato = serializers.CharField(required=False, max_length=20)
    duracion_segundos = serializers.DecimalField(
        required=False,
        max_digits=7,
        decimal_places=2,
    )
    idioma = serializers.CharField(required=False, max_length=10)

    def validate(self, attrs):
        required_for_create = ("ruta_recurso", "formato", "duracion_segundos")
        if "audio_id" not in attrs and not all(
            field in attrs for field in required_for_create
        ):
            raise serializers.ValidationError(
                "Para agregar un audio debes indicar ruta_recurso, formato y duracion_segundos."
            )
        if "audio_id" in attrs and len(attrs) == 1:
            raise serializers.ValidationError(
                "Indica al menos un campo para actualizar el audio."
            )
        return attrs


class EjercicioUpdateSerializer(serializers.ModelSerializer):
    opciones = OpcionUpdateSerializer(many=True, required=False)
    audios = AudioMaterialUpdateSerializer(many=True, required=False)
    frases_objetivo = serializers.ListField(
        child=serializers.CharField(allow_blank=False),
        required=False,
    )

    class Meta:
        model = Ejercicio
        fields = (
            "ejercicio_id",
            "nivel",
            "tipo",
            "orden",
            "enunciado",
            "frases_objetivo",
            "instruccion",
            "obligatorio",
            "contenido",
            "idioma",
            "opciones",
            "audios",
        )
        read_only_fields = ("ejercicio_id", "nivel")

    def validate(self, attrs):
        if self.instance.intentos.exists():
            raise ExerciseHasAttempts()

        for field_name, model, id_field in (
            ("opciones", Opcion, "opcion_id"),
            ("audios", AudioMaterial, "audio_id"),
        ):
            items = attrs.get(field_name, [])
            item_ids = [item[id_field] for item in items if id_field in item]
            if len(item_ids) != len(set(item_ids)):
                raise serializers.ValidationError(
                    {field_name: "No repitas identificadores en la misma solicitud."}
                )
            related_ids = set(
                model.objects.filter(
                    ejercicio=self.instance,
                    pk__in=item_ids,
                ).values_list("pk", flat=True)
            )
            if related_ids != set(item_ids):
                raise serializers.ValidationError({
                    field_name: "Uno o más identificadores no pertenecen a este ejercicio."
                })

        return attrs

    @transaction.atomic
    def update(self, instance, validated_data):
        if instance.intentos.exists():
            raise ExerciseHasAttempts()

        opciones = validated_data.pop("opciones", [])
        audios = validated_data.pop("audios", [])

        for attribute, value in validated_data.items():
            setattr(instance, attribute, value)
        if validated_data:
            instance.save()

        for opcion_data in opciones:
            opcion_id = opcion_data.pop("opcion_id", None)
            if opcion_id:
                opcion = instance.opciones.get(pk=opcion_id)
                for attribute, value in opcion_data.items():
                    setattr(opcion, attribute, value)
                opcion.save(update_fields=tuple(opcion_data))
            else:
                Opcion.objects.create(ejercicio=instance, **opcion_data)

        for audio_data in audios:
            audio_id = audio_data.pop("audio_id", None)
            if audio_id:
                audio = instance.audios.get(pk=audio_id)
                for attribute, value in audio_data.items():
                    setattr(audio, attribute, value)
                audio.save(update_fields=tuple(audio_data))
            else:
                AudioMaterial.objects.create(ejercicio=instance, **audio_data)

        return instance


class NivelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Nivel
        fields = ("nivel_id", "numero", "titulo", "descripcion")


class NivelDetailSerializer(NivelSerializer):
    ejercicios = EjercicioSerializer(many=True, read_only=True)

    class Meta(NivelSerializer.Meta):
        fields = NivelSerializer.Meta.fields + ("ejercicios",)