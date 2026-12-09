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


class OfflineValidationPackageSerializer(serializers.ModelSerializer):
    ejercicios = serializers.SerializerMethodField()

    class Meta:
        model = Nivel
        fields = ("nivel_id", "ejercicios")

    def get_ejercicios(self, level):
        result = []
        for exercise in level.ejercicios.all():
            item = {
                "ejercicio_id": str(exercise.ejercicio_id),
                "tipo": exercise.tipo,
                "recompensa_soles": exercise.recompensa_soles,
            }
            if exercise.tipo == exercise.Tipo.SELECCION:
                item["opciones_correctas"] = [
                    str(option_id)
                    for option_id in exercise.opciones.filter(
                        es_correcta=True,
                    ).values_list("opcion_id", flat=True)
                ]
            elif exercise.tipo == exercise.Tipo.TEXTO_ALTERNATIVO:
                item["respuestas_aceptadas"] = [
                    answer.strip().casefold()
                    for answer in exercise.opciones.filter(
                        es_correcta=True,
                    ).values_list("texto", flat=True)
                ]
            elif exercise.tipo == exercise.Tipo.SOPA_DE_LETRAS:
                item["palabras"] = [
                    {
                        "palabra_id": str(word.palabra_id),
                        "fila_inicio": word.fila_inicio,
                        "columna_inicio": word.columna_inicio,
                        "fila_fin": word.fila_fin,
                        "columna_fin": word.columna_fin,
                    }
                    for word in exercise.sopa_letras.palabras.all()
                ]
            elif exercise.tipo == exercise.Tipo.UNIR_CON_LINEAS:
                item["soluciones"] = [
                    {
                        "enunciado_union_id": str(sentence.enunciado_union_id),
                        "personaje": str(sentence.solucion.personaje_id),
                        **({"ocupacion": str(sentence.solucion.ocupacion_id)} if sentence.solucion.ocupacion_id else {}),
                        **({"lugar": str(sentence.solucion.lugar_id)} if sentence.solucion.lugar_id else {}),
                        **({"pais": str(sentence.solucion.pais_id)} if sentence.solucion.pais_id else {}),
                    }
                    for sentence in exercise.unir_lineas.enunciados.all()
                ]
            elif exercise.tipo == exercise.Tipo.BUSCAR_OBJETOS:
                item["objetos"] = [
                    {
                        "objeto_id": str(obj.objeto_id),
                        "x": str(obj.x),
                        "y": str(obj.y),
                        "ancho": str(obj.ancho),
                        "alto": str(obj.alto),
                    }
                    for obj in exercise.busqueda_objetos.objetos.all()
                ]
            result.append(item)
        return result