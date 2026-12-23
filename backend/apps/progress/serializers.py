from rest_framework import serializers

from apps.content.models import (
    Ejercicio,
    ElementoUnion,
    EnunciadoUnion,
    ObjetoBuscable,
    Opcion,
    PalabraSopaDeLetras,
)

from .models import (
    Intento,
    IntentoOral,
    IntentoSeleccion,
    IntentoTextoAlternativo,
    ProgresoNivel,
    ReinicioProgreso,
    RegistroNivel,
    ResultadoVerificacionOral,
    Retroalimentacion,
)


class ProgresoNivelSerializer(serializers.ModelSerializer):
    nivel_titulo = serializers.CharField(source="nivel.titulo", read_only=True)
    ejercicios_completados = serializers.SerializerMethodField()
    ejercicios_totales = serializers.SerializerMethodField()
    recompensa_otorgada = serializers.SerializerMethodField()

    class Meta:
        model = ProgresoNivel
        fields = (
            "progreso_id",
            "nivel",
            "nivel_titulo",
            "estado",
            "fecha_inicio",
            "fecha_finalizacion",
            "fecha_reinicio",
            "ejercicios_completados",
            "ejercicios_totales",
            "recompensa_otorgada",
        )
        read_only_fields = fields

    def get_recompensa_otorgada(self, progress):
        return RegistroNivel.objects.filter(
            jugador=progress.jugador,
            nivel=progress.nivel,
        ).exists()

    def get_ejercicios_completados(self, progress):
        attempts = Intento.objects.filter(
            jugador=progress.jugador,
            ejercicio__nivel=progress.nivel,
            ejercicio__obligatorio=True,
            completado=True,
        )
        if progress.fecha_reinicio:
            attempts = attempts.filter(fecha_hora__gt=progress.fecha_reinicio)
        return attempts.values("ejercicio_id").distinct().count()

    def get_ejercicios_totales(self, progress):
        return progress.nivel.ejercicios.filter(obligatorio=True).count()


class RegistroNivelSerializer(serializers.ModelSerializer):
    nivel_titulo = serializers.CharField(source="nivel.titulo", read_only=True)

    class Meta:
        model = RegistroNivel
        fields = ("registro_id", "nivel", "nivel_titulo", "fecha_finalizacion", "puntaje_total", "cantidad_aciertos", "cantidad_errores", "soles_ganados")
        read_only_fields = fields


class ReinicioProgresoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReinicioProgreso
        fields = (
            "reinicio_id",
            "nivel",
            "nivel_numero",
            "nivel_titulo",
            "estado_anterior",
            "fecha_reinicio",
            "ejercicios_completados",
            "ejercicios_totales",
            "puntaje_acumulado",
            "fecha_reinicio",
        )
        read_only_fields = fields


class RetroalimentacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Retroalimentacion
        fields = ("retroalimentacion_id", "tipo", "mensaje_es", "explicacion")
        read_only_fields = fields


class PalabraEncontradaInputSerializer(serializers.Serializer):
    palabra_id = serializers.UUIDField()
    fila_inicio = serializers.IntegerField(min_value=0)
    columna_inicio = serializers.IntegerField(min_value=0)
    fila_fin = serializers.IntegerField(min_value=0)
    columna_fin = serializers.IntegerField(min_value=0)


class RespuestaUnionInputSerializer(serializers.Serializer):
    enunciado_union_id = serializers.UUIDField()
    personaje = serializers.UUIDField()
    ocupacion = serializers.UUIDField(required=False, allow_null=True)
    lugar = serializers.UUIDField(required=False, allow_null=True)
    pais = serializers.UUIDField(required=False, allow_null=True)


class ObjetoEncontradoInputSerializer(serializers.Serializer):
    objeto_id = serializers.UUIDField()
    x = serializers.DecimalField(max_digits=6, decimal_places=5, min_value=0,
                                 max_value=1)
    y = serializers.DecimalField(max_digits=6, decimal_places=5, min_value=0,
                                 max_value=1)


class IntentoCreateSerializer(serializers.Serializer):
    intento_id = serializers.UUIDField(required=False)
    ejercicio = serializers.UUIDField()
    opcion_seleccionada = serializers.UUIDField(required=False,
                                                allow_null=True)
    respuesta_texto = serializers.CharField(required=False, allow_blank=True)
    palabras_encontradas = PalabraEncontradaInputSerializer(many=True,
                                                            required=False,
                                                            allow_empty=False)
    matriz = serializers.ListField(
        child=serializers.ListField(
            child=serializers.CharField(min_length=1, max_length=1),
            allow_empty=False,
        ),
        required=False,
        allow_empty=False,
    )
    respuestas_union = RespuestaUnionInputSerializer(many=True,
                                                     required=False,
                                                     allow_empty=False)
    objetos_encontrados = ObjetoEncontradoInputSerializer(many=True,
                                                          required=False,
                                                          allow_empty=False)

    def validate(self, attrs):
        try:
            ejercicio = Ejercicio.objects.get(ejercicio_id=attrs["ejercicio"])
        except Ejercicio.DoesNotExist:
            raise serializers.ValidationError({"ejercicio": "El ejercicio no existe."})
        attrs["ejercicio_obj"] = ejercicio
        if ejercicio.tipo == Ejercicio.Tipo.ORAL:
            raise serializers.ValidationError(
                {"ejercicio": "Los ejercicios orales deben enviarse al endpoint de evaluación de voz."}
            )

        opcion_id = attrs.get("opcion_seleccionada")
        if ejercicio.tipo == Ejercicio.Tipo.SELECCION and opcion_id:
            try:
                attrs["opcion_obj"] = Opcion.objects.get(opcion_id=opcion_id,
                                                         ejercicio=ejercicio)
            except Opcion.DoesNotExist:
                raise serializers.ValidationError({"opcion_seleccionada": "La opción no pertenece al ejercicio."})
        elif ejercicio.tipo == Ejercicio.Tipo.SELECCION:
            raise serializers.ValidationError({"opcion_seleccionada": "Debes seleccionar una opción."})

        if ejercicio.tipo == Ejercicio.Tipo.TEXTO_ALTERNATIVO and "respuesta_texto" not in attrs:
            raise serializers.ValidationError({"respuesta_texto": "Debes enviar una respuesta."})

        activity_fields = {
            Ejercicio.Tipo.SOPA_DE_LETRAS: ("palabras_encontradas", "sopa_letras", PalabraSopaDeLetras, "sopa"),
            Ejercicio.Tipo.UNIR_CON_LINEAS: ("respuestas_union", "unir_lineas", EnunciadoUnion, "ejercicio_union"),
            Ejercicio.Tipo.BUSCAR_OBJETOS: ("objetos_encontrados", "busqueda_objetos", ObjetoBuscable, "busqueda"),
        }
        activity = activity_fields.get(ejercicio.tipo)
        if activity:
            response_field, config_relation, child_model, parent_field = activity
            responses = attrs.get(response_field)
            if not responses:
                raise serializers.ValidationError({response_field: "Debes enviar al menos una respuesta."})
            config = getattr(ejercicio, config_relation, None)
            if config is None:
                raise serializers.ValidationError({"ejercicio": "La actividad no tiene una configuración válida."})
            valid_ids = set(
                child_model.objects.filter(**{parent_field: config}).values_list(
                    "pk",
                    flat=True,
                )
            )
            id_field = {
                Ejercicio.Tipo.SOPA_DE_LETRAS: "palabra_id",
                Ejercicio.Tipo.UNIR_CON_LINEAS: "enunciado_union_id",
                Ejercicio.Tipo.BUSCAR_OBJETOS: "objeto_id",
            }[ejercicio.tipo]
            response_ids = [response[id_field] for response in responses]
            if len(response_ids) != len(set(response_ids)):
                raise serializers.ValidationError({response_field: "No repitas respuestas."})
            if not set(response_ids).issubset(valid_ids):
                raise serializers.ValidationError({response_field: "Hay respuestas que no pertenecen a este ejercicio."})

            if ejercicio.tipo == Ejercicio.Tipo.UNIR_CON_LINEAS:
                valid_element_ids = set(
                    ElementoUnion.objects.filter(
                        ejercicio_union=config,
                    ).values_list("pk", flat=True)
                )
                submitted_elements = {
                    response[field]
                    for response in responses
                    for field in ("personaje", "ocupacion", "lugar", "pais")
                    if response.get(field)
                }
                if not submitted_elements.issubset(valid_element_ids):
                    raise serializers.ValidationError({response_field: "Los elementos deben pertenecer a este ejercicio."})
                for response in responses:
                    if not response.get("pais") and not (response.get("ocupacion") and response.get("lugar")):
                        raise serializers.ValidationError({
                            response_field: "Cada respuesta de unión debe indicar país o bien ocupación y lugar."
                        })
        return attrs


class IntentoSerializer(serializers.ModelSerializer):
    retroalimentaciones = RetroalimentacionSerializer(many=True,
                                                      read_only=True)

    class Meta:
        model = Intento
        fields = (
            "intento_id",
            "ejercicio",
            "tipo_intento",
            "fecha_hora",
            "completado",
            "es_correcto",
            "puntuacion",
            "estado_sincronizacion",
            "retroalimentaciones",
        )
        read_only_fields = fields


class ResultadoVerificacionOralSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResultadoVerificacionOral
        fields = ("resultado_id", "puntuacion", "detalle_evaluacion",
                  "evaluacion_fonetica")
        read_only_fields = fields
