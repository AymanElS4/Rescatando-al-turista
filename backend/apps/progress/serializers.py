from rest_framework import serializers

from apps.content.models import Ejercicio, Opcion

from .models import (
    Intento,
    IntentoOral,
    IntentoSeleccion,
    IntentoTextoAlternativo,
    ProgresoNivel,
    RegistroNivel,
    ResultadoVerificacionOral,
    Retroalimentacion,
)


class ProgresoNivelSerializer(serializers.ModelSerializer):
    nivel_titulo = serializers.CharField(source="nivel.titulo", read_only=True)

    class Meta:
        model = ProgresoNivel
        fields = ("progreso_id", "nivel", "nivel_titulo", "estado", "fecha_inicio", "fecha_finalizacion")
        read_only_fields = fields


class RegistroNivelSerializer(serializers.ModelSerializer):
    nivel_titulo = serializers.CharField(source="nivel.titulo", read_only=True)

    class Meta:
        model = RegistroNivel
        fields = ("registro_id", "nivel", "nivel_titulo", "fecha_finalizacion", "puntaje_total", "cantidad_aciertos", "cantidad_errores")
        read_only_fields = fields


class IntentoCreateSerializer(serializers.Serializer):
    intento_id = serializers.UUIDField(required=False)
    ejercicio = serializers.UUIDField()
    opcion_seleccionada = serializers.UUIDField(required=False, allow_null=True)
    respuesta_texto = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        try:
            ejercicio = Ejercicio.objects.get(ejercicio_id=attrs["ejercicio"])
        except Ejercicio.DoesNotExist:
            raise serializers.ValidationError({"ejercicio": "El ejercicio no existe."})
        attrs["ejercicio_obj"] = ejercicio

        opcion_id = attrs.get("opcion_seleccionada")
        if opcion_id:
            try:
                attrs["opcion_obj"] = Opcion.objects.get(opcion_id=opcion_id, ejercicio=ejercicio)
            except Opcion.DoesNotExist:
                raise serializers.ValidationError({"opcion_seleccionada": "La opción no pertenece al ejercicio."})
        elif ejercicio.tipo == Ejercicio.Tipo.SELECCION:
            raise serializers.ValidationError({"opcion_seleccionada": "Debes seleccionar una opción."})
        return attrs


class IntentoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Intento
        fields = ("intento_id", "ejercicio", "tipo_intento", "fecha_hora", "completado", "puntuacion", "estado_sincronizacion")
        read_only_fields = fields


class ResultadoVerificacionOralSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResultadoVerificacionOral
        fields = ("resultado_id", "puntuacion", "detalle_evaluacion", "evaluacion_fonetica")
        read_only_fields = fields


class RetroalimentacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Retroalimentacion
        fields = ("retroalimentacion_id", "tipo", "mensaje_es", "explicacion")
        read_only_fields = fields