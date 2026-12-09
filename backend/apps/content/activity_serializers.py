from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from .models import (
    AudioMaterial,
    BusquedaObjetos,
    Ejercicio,
    ElementoUnion,
    EnunciadoUnion,
    ObjetoBuscable,
    Opcion,
    PalabraSopaDeLetras,
    SolucionEnunciadoUnion,
    SopaDeLetras,
    UnirConLineas,
)


class PalabraSopaDeLetrasSerializer(serializers.ModelSerializer):
    class Meta:
        model = PalabraSopaDeLetras
        fields = (
            "palabra_id", "palabra", "traduccion", "pista", "recurso_visual",
            "orden", "fila_inicio", "columna_inicio", "fila_fin", "columna_fin",
        )


class PalabraSopaDeLetrasJugadorSerializer(serializers.ModelSerializer):
    class Meta:
        model = PalabraSopaDeLetras
        fields = ("palabra_id", "palabra", "traduccion", "pista", "recurso_visual", "orden")


class SopaDeLetrasJugadorSerializer(serializers.ModelSerializer):
    palabras = PalabraSopaDeLetrasJugadorSerializer(many=True, read_only=True)

    class Meta:
        model = SopaDeLetras
        fields = ("filas", "columnas", "matriz", "palabras")


class SolucionEnunciadoUnionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SolucionEnunciadoUnion
        fields = ("personaje", "ocupacion", "lugar", "pais", "explicacion_es")

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if data.get("pais") is None:
            data.pop("pais", None)
        if data.get("ocupacion") is None:
            data.pop("ocupacion", None)
        if data.get("lugar") is None:
            data.pop("lugar", None)
        return data


class ElementoUnionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ElementoUnion
        fields = ("elemento_id", "categoria", "contenido", "traduccion", "recurso_visual", "orden")


class EnunciadoUnionAdminSerializer(serializers.ModelSerializer):
    solucion = SolucionEnunciadoUnionSerializer(read_only=True)

    class Meta:
        model = EnunciadoUnion
        fields = ("enunciado_union_id", "texto", "audio", "orden", "solucion")


class EnunciadoUnionJugadorSerializer(serializers.ModelSerializer):
    audio = serializers.SerializerMethodField()

    class Meta:
        model = EnunciadoUnion
        fields = ("enunciado_union_id", "texto", "audio", "orden")

    def get_audio(self, instance):
        if not instance.audio_id:
            return None
        return {
            "audio_id": str(instance.audio.audio_id),
            "ruta_recurso": instance.audio.ruta_recurso,
            "formato": instance.audio.formato,
            "duracion_segundos": str(instance.audio.duracion_segundos),
            "idioma": instance.audio.idioma,
        }


class UnirConLineasAdminSerializer(serializers.ModelSerializer):
    enunciados = EnunciadoUnionAdminSerializer(many=True, read_only=True)
    elementos = ElementoUnionSerializer(many=True, read_only=True)

    class Meta:
        model = UnirConLineas
        fields = ("mezclar_elementos", "enunciados", "elementos")


class UnirConLineasJugadorSerializer(serializers.ModelSerializer):
    enunciados = EnunciadoUnionJugadorSerializer(many=True, read_only=True)
    elementos = ElementoUnionSerializer(many=True, read_only=True)

    class Meta:
        model = UnirConLineas
        fields = ("mezclar_elementos", "enunciados", "elementos")


class ObjetoBuscableAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = ObjetoBuscable
        fields = (
            "objeto_id", "nombre", "pista", "recurso_visual", "x", "y",
            "ancho", "alto", "orden",
        )


class ObjetoBuscableJugadorSerializer(serializers.ModelSerializer):
    class Meta:
        model = ObjetoBuscable
        fields = ("objeto_id", "nombre", "pista", "recurso_visual", "orden")


class BusquedaObjetosAdminSerializer(serializers.ModelSerializer):
    objetos = ObjetoBuscableAdminSerializer(many=True, read_only=True)

    class Meta:
        model = BusquedaObjetos
        fields = ("escena_recurso", "objetos")


class BusquedaObjetosJugadorSerializer(serializers.ModelSerializer):
    objetos = ObjetoBuscableJugadorSerializer(many=True, read_only=True)

    class Meta:
        model = BusquedaObjetos
        fields = ("escena_recurso", "objetos")


class SopaDeLetrasSerializer(serializers.ModelSerializer):
    palabras = PalabraSopaDeLetrasSerializer(many=True, read_only=True)

    class Meta:
        model = SopaDeLetras
        fields = ("filas", "columnas", "matriz", "palabras")


class OpcionAdminOutputSerializer(serializers.ModelSerializer):
    class Meta:
        model = Opcion
        fields = ("opcion_id", "texto", "es_correcta", "explicacion_es")


class AudioAdminOutputSerializer(serializers.ModelSerializer):
    class Meta:
        model = AudioMaterial
        fields = ("audio_id", "ruta_recurso", "formato", "duracion_segundos", "idioma")


class SopaPalabraInputSerializer(serializers.ModelSerializer):
    palabra_id = serializers.UUIDField(required=False)

    class Meta:
        model = PalabraSopaDeLetras
        fields = (
            "palabra_id", "palabra", "traduccion", "pista", "recurso_visual",
            "orden", "fila_inicio", "columna_inicio", "fila_fin", "columna_fin",
        )
        extra_kwargs = {
            "palabra": {"required": False},
            "traduccion": {"required": False},
            "pista": {"required": False},
            "recurso_visual": {"required": False},
            "orden": {"required": False},
            "fila_inicio": {"required": False},
            "columna_inicio": {"required": False},
            "fila_fin": {"required": False},
            "columna_fin": {"required": False},
        }


class SopaInputSerializer(serializers.Serializer):
    filas = serializers.IntegerField(min_value=1, required=False)
    columnas = serializers.IntegerField(min_value=1, required=False)
    matriz = serializers.JSONField(required=False)
    palabras = SopaPalabraInputSerializer(many=True, required=False)


class ElementoUnionInputSerializer(serializers.ModelSerializer):
    elemento_id = serializers.UUIDField(required=False)

    class Meta:
        model = ElementoUnion
        fields = ("elemento_id", "categoria", "contenido", "traduccion", "recurso_visual", "orden")
        extra_kwargs = {
            "categoria": {"required": False},
            "contenido": {"required": False},
            "traduccion": {"required": False},
            "recurso_visual": {"required": False},
            "orden": {"required": False},
        }


class SolucionInputSerializer(serializers.Serializer):
    personaje = serializers.UUIDField()
    ocupacion = serializers.UUIDField(required=False, allow_null=True)
    lugar = serializers.UUIDField(required=False, allow_null=True)
    pais = serializers.UUIDField(required=False, allow_null=True)
    explicacion_es = serializers.CharField(required=False, allow_blank=True)


class EnunciadoUnionInputSerializer(serializers.ModelSerializer):
    enunciado_union_id = serializers.UUIDField(required=False)
    audio = serializers.UUIDField(required=False, allow_null=True)
    solucion = SolucionInputSerializer(required=False)

    class Meta:
        model = EnunciadoUnion
        fields = ("enunciado_union_id", "texto", "audio", "orden", "solucion")
        extra_kwargs = {"texto": {"required": False}, "orden": {"required": False}}


class UnirInputSerializer(serializers.Serializer):
    mezclar_elementos = serializers.BooleanField(required=False)
    elementos = ElementoUnionInputSerializer(many=True, required=False)
    enunciados = EnunciadoUnionInputSerializer(many=True, required=False)


class ObjetoBuscableInputSerializer(serializers.ModelSerializer):
    objeto_id = serializers.UUIDField(required=False)

    class Meta:
        model = ObjetoBuscable
        fields = (
            "objeto_id", "nombre", "pista", "recurso_visual", "x", "y",
            "ancho", "alto", "orden",
        )
        extra_kwargs = {
            "nombre": {"required": False},
            "pista": {"required": False},
            "recurso_visual": {"required": False},
            "x": {"required": False},
            "y": {"required": False},
            "ancho": {"required": False},
            "alto": {"required": False},
            "orden": {"required": False},
        }


class BusquedaInputSerializer(serializers.Serializer):
    escena_recurso = serializers.CharField(max_length=500, required=False)
    objetos = ObjetoBuscableInputSerializer(many=True, required=False)


class OpcionInputSerializer(serializers.Serializer):
    opcion_id = serializers.UUIDField(required=False)
    texto = serializers.CharField(required=False)
    es_correcta = serializers.BooleanField(required=False)
    explicacion_es = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        if "opcion_id" not in attrs and "texto" not in attrs:
            raise serializers.ValidationError({"texto": "Es obligatorio al crear una opción."})
        return attrs


class AudioInputSerializer(serializers.Serializer):
    audio_id = serializers.UUIDField(required=False)
    ruta_recurso = serializers.CharField(required=False, max_length=255)
    formato = serializers.CharField(required=False, max_length=20)
    duracion_segundos = serializers.DecimalField(required=False, max_digits=7, decimal_places=2)
    idioma = serializers.CharField(required=False, max_length=10)

    def validate(self, attrs):
        required = ("ruta_recurso", "formato", "duracion_segundos")
        if "audio_id" not in attrs and any(key not in attrs for key in required):
            raise serializers.ValidationError("ruta_recurso, formato y duracion_segundos son requeridos al crear un audio.")
        return attrs


def _record_data(instance, fields):
    return {
        field: getattr(instance, f"{field}_id" if field in ("audio",) else field)
        for field in fields
    }


def _merge_collection(
    existing, incoming, id_field, fields, label, required_fields=None,
    allow_new_ids=False, model=None,
):
    """Validate IDs and merge sparse updates; a supplied list replaces the collection."""
    existing_by_id = {obj.pk: obj for obj in existing}
    seen = set()
    result = []
    for submitted in incoming:
        data = dict(submitted)
        item_id = data.pop(id_field, None)
        if item_id is not None:
            if item_id in seen:
                raise serializers.ValidationError(
                    {label: "No repitas identificadores en la misma solicitud."}
                )
            seen.add(item_id)
            instance = existing_by_id.get(item_id)
            if instance is None:
                if not allow_new_ids or (model and model.objects.filter(pk=item_id).exists()):
                    raise serializers.ValidationError(
                        {label: "Uno o más identificadores no pertenecen a este ejercicio."}
                    )
                missing = [
                    field for field in (required_fields if required_fields is not None else fields)
                    if field not in data
                ]
                if missing:
                    raise serializers.ValidationError(
                        {label: f"Faltan campos requeridos para crear un elemento: {', '.join(missing)}."}
                    )
                merged = {id_field: item_id, **data}
            else:
                merged = _record_data(instance, fields)
                merged.update(data)
                merged[id_field] = item_id
        else:
            missing = [
                field for field in (required_fields if required_fields is not None else fields)
                if field not in data
            ]
            if missing:
                raise serializers.ValidationError(
                    {label: f"Faltan campos requeridos para crear un elemento: {', '.join(missing)}."}
                )
            merged = data
        result.append(merged)
    return result


def _required_config_fields(data, required, label):
    missing = [field for field in required if field not in data]
    if missing:
        raise serializers.ValidationError(
            {label: f"Faltan campos requeridos: {', '.join(missing)}."}
        )


def _validate_unique_order(items, label, category_field=None):
    seen = set()
    for item in items:
        key = (item.get(category_field), item["orden"]) if category_field else item["orden"]
        if key in seen:
            raise serializers.ValidationError(
                {label: "No repitas el orden dentro de una misma categoría."}
            )
        seen.add(key)


def _validate_word_grid(rows, columns, matrix, words):
    if not isinstance(matrix, list) or len(matrix) != rows:
        raise serializers.ValidationError({"matriz": "La cantidad de filas no coincide con filas."})
    for row in matrix:
        if (
            not isinstance(row, list)
            or len(row) != columns
            or any(not isinstance(cell, str) or len(cell) != 1 for cell in row)
        ):
            raise serializers.ValidationError(
                {"matriz": "Cada fila debe contener exactamente columnas caracteres individuales."}
            )

    for word in words:
        start_row, end_row = word["fila_inicio"], word["fila_fin"]
        start_col, end_col = word["columna_inicio"], word["columna_fin"]
        if not (0 <= start_row < rows and 0 <= end_row < rows):
            raise serializers.ValidationError({"palabras": "Las coordenadas de fila están fuera de la matriz."})
        if not (0 <= start_col < columns and 0 <= end_col < columns):
            raise serializers.ValidationError({"palabras": "Las coordenadas de columna están fuera de la matriz."})
        delta_row, delta_col = end_row - start_row, end_col - start_col
        if delta_row and delta_col and abs(delta_row) != abs(delta_col):
            raise serializers.ValidationError({"palabras": "La palabra debe estar en línea recta."})
        steps = max(abs(delta_row), abs(delta_col))
        target = "".join(
            character for character in word["palabra"].upper() if not character.isspace()
        )
        if steps + 1 != len(target):
            raise serializers.ValidationError(
                {"palabras": f"Las coordenadas no cubren la palabra {word['palabra']} completa."}
            )
        step_row = (delta_row > 0) - (delta_row < 0)
        step_col = (delta_col > 0) - (delta_col < 0)
        found = "".join(
            matrix[start_row + index * step_row][start_col + index * step_col].upper()
            for index in range(steps + 1)
        )
        if found != target:
            raise serializers.ValidationError(
                {"palabras": f"La palabra {word['palabra']} no coincide con la cuadrícula."}
            )


class EjercicioActivityAdminSerializer(serializers.ModelSerializer):
    opciones = OpcionInputSerializer(many=True, required=False, write_only=True)
    audios = AudioInputSerializer(many=True, required=False, write_only=True)
    frases_objetivo = serializers.ListField(
        child=serializers.CharField(allow_blank=False),
        required=False,
    )
    sopa_letras = SopaInputSerializer(required=False)
    unir_lineas = UnirInputSerializer(required=False)
    busqueda_objetos = BusquedaInputSerializer(required=False)

    class Meta:
        model = Ejercicio
        fields = (
            "ejercicio_id", "nivel", "tipo", "orden", "enunciado", "instruccion",
            "frases_objetivo",
            "recompensa_soles", "obligatorio", "contenido", "idioma", "introduccion_titulo",
            "introduccion_contenido", "objetivo_aprendizaje",
            "introduccion_recurso_visual", "opciones", "audios",
            "sopa_letras", "unir_lineas", "busqueda_objetos",
        )
        read_only_fields = ("ejercicio_id",)

    def get_fields(self):
        fields = super().get_fields()
        if self.instance is not None:
            fields["nivel"].read_only = True
        return fields

    def validate(self, attrs):
        current_type = attrs.get("tipo", getattr(self.instance, "tipo", None))
        current_configs = {
            Ejercicio.Tipo.SOPA_DE_LETRAS: "sopa_letras",
            Ejercicio.Tipo.UNIR_CON_LINEAS: "unir_lineas",
            Ejercicio.Tipo.BUSCAR_OBJETOS: "busqueda_objetos",
        }
        config_relations = {
            "sopa_letras": "sopa_letras",
            "unir_lineas": "unir_lineas",
            "busqueda_objetos": "busqueda_objetos",
        }

        if self.instance:
            for exercise_type, relation in current_configs.items():
                if getattr(self.instance, relation, None) is not None and current_type != exercise_type:
                    raise serializers.ValidationError(
                        {"tipo": "No se puede cambiar el tipo de un ejercicio que ya tiene configuración especializada."}
                    )

        for exercise_type, field in current_configs.items():
            if field in attrs and current_type != exercise_type:
                raise serializers.ValidationError({"tipo": f"{field} no corresponde al tipo {current_type}."})
            if current_type == exercise_type:
                has_config = bool(self.instance and getattr(self.instance, config_relations[field], None))
                if field not in attrs and not has_config:
                    raise serializers.ValidationError({field: "La configuración de esta actividad es obligatoria."})

        if "sopa_letras" in attrs:
            self._validate_sopa(attrs["sopa_letras"])
        if "unir_lineas" in attrs:
            self._validate_unir(attrs["unir_lineas"], attrs.get("audios", []))
        if "busqueda_objetos" in attrs:
            self._validate_busqueda(attrs["busqueda_objetos"])
        self._validate_existing_nested_ids(attrs)
        return attrs

    def _validate_existing_nested_ids(self, attrs):
        for field, model, id_field, relation in (
            ("opciones", Opcion, "opcion_id", self.instance.opciones if self.instance else None),
            ("audios", AudioMaterial, "audio_id", self.instance.audios if self.instance else None),
        ):
            items = attrs.get(field, [])
            ids = [item[id_field] for item in items if id_field in item]
            if len(ids) != len(set(ids)):
                raise serializers.ValidationError({field: "No repitas identificadores en la misma solicitud."})
            if self.instance:
                valid_ids = set(relation.filter(pk__in=ids).values_list("pk", flat=True))
                if set(ids) != valid_ids and ids:
                    raise serializers.ValidationError(
                        {field: "Uno o más identificadores no pertenecen a este ejercicio."}
                    )
            elif ids and model.objects.filter(pk__in=ids).exists():
                raise serializers.ValidationError(
                    {field: "No se puede reutilizar un identificador de otro ejercicio."}
                )

    def _validate_sopa(self, data):
        instance = self.instance
        current = getattr(instance, "sopa_letras", None) if instance else None
        _required_config_fields(data, ("filas", "columnas", "matriz") if not current else (), "sopa_letras")
        rows = data.get("filas", getattr(current, "filas", None))
        columns = data.get("columnas", getattr(current, "columnas", None))
        matrix = data.get("matriz", getattr(current, "matriz", None))
        if rows is None or columns is None or matrix is None:
            raise serializers.ValidationError({"sopa_letras": "Filas, columnas y matriz son obligatorias."})
        if "palabras" in data:
            words = _merge_collection(
                current.palabras.all() if current else [],
                data["palabras"],
                "palabra_id",
                ("palabra", "traduccion", "pista", "recurso_visual", "orden", "fila_inicio",
                 "columna_inicio", "fila_fin", "columna_fin"),
                "sopa_letras.palabras",
                required_fields=("palabra", "recurso_visual", "orden", "fila_inicio",
                                 "columna_inicio", "fila_fin", "columna_fin"),
                allow_new_ids=True,
                model=PalabraSopaDeLetras,
            )
        elif current:
            words = [_record_data(item, ("palabra", "traduccion", "pista", "recurso_visual",
                                         "orden", "fila_inicio", "columna_inicio", "fila_fin",
                                         "columna_fin")) | {"palabra_id": item.pk}
                     for item in current.palabras.all()]
        else:
            words = []
        if not words:
            raise serializers.ValidationError({"sopa_letras.palabras": "Debe existir al menos una palabra."})
        _validate_unique_order(words, "sopa_letras.palabras")
        _validate_word_grid(rows, columns, matrix, words)
        data["_effective_words"] = words

    def _validate_unir(self, data, submitted_audios):
        instance = self.instance
        current = getattr(instance, "unir_lineas", None) if instance else None
        _required_config_fields(data, ("mezclar_elementos", "elementos", "enunciados")
                                if not current else (), "unir_lineas")
        elements = data.get("elementos")
        if elements is not None:
            elements = _merge_collection(
                current.elementos.all() if current else [], elements, "elemento_id",
                ("categoria", "contenido", "traduccion", "recurso_visual", "orden"),
                "unir_lineas.elementos",
                required_fields=("categoria", "contenido", "orden"),
                allow_new_ids=True,
                model=ElementoUnion,
            )
        elif current:
            fields = ("categoria", "contenido", "traduccion", "recurso_visual", "orden")
            elements = [_record_data(item, fields) | {"elemento_id": item.pk}
                        for item in current.elementos.all()]
        else:
            elements = []
        if not elements:
            raise serializers.ValidationError({"unir_lineas.elementos": "Debe existir al menos un elemento."})
        _validate_unique_order(elements, "unir_lineas.elementos", "categoria")
        elements_by_id = {
            item["elemento_id"]: item for item in elements if "elemento_id" in item
        }
        categories = {item["categoria"] for item in elements}
        triplet_categories = {
            ElementoUnion.Categoria.PERSONAJE,
            ElementoUnion.Categoria.OCUPACION,
            ElementoUnion.Categoria.LUGAR,
        }
        country_pair_categories = {
            ElementoUnion.Categoria.PERSONAJE,
            ElementoUnion.Categoria.PAIS,
        }
        if categories not in (triplet_categories, country_pair_categories):
            raise serializers.ValidationError(
                {"unir_lineas.elementos": "Debe haber elementos PERSONAJE, OCUPACION y LUGAR, o bien PERSONAJE y PAIS."}
            )

        incoming_sentences = data.get("enunciados")
        if incoming_sentences is not None:
            current_sentences = {
                item.pk: item for item in (current.enunciados.all() if current else [])
            }
            sentences = []
            seen_sentence_ids = set()
            for submitted in incoming_sentences:
                sentence_data = dict(submitted)
                sentence_id = sentence_data.pop("enunciado_union_id", None)
                solution = sentence_data.pop("solucion", None)
                if sentence_id:
                    if sentence_id in seen_sentence_ids or sentence_id not in current_sentences:
                        if (
                            sentence_id in seen_sentence_ids
                            or EnunciadoUnion.objects.filter(pk=sentence_id).exists()
                        ):
                            raise serializers.ValidationError(
                                {"unir_lineas.enunciados": "El identificador no pertenece a este ejercicio o está repetido."}
                            )
                        missing = [key for key in ("texto", "orden") if key not in sentence_data]
                        if missing:
                            raise serializers.ValidationError(
                                {"unir_lineas.enunciados": f"Faltan campos requeridos: {', '.join(missing)}."}
                            )
                        merged = sentence_data
                        merged["enunciado_union_id"] = sentence_id
                        merged["audio"] = sentence_data.get("audio")
                        if solution is not None:
                            merged["solucion"] = solution
                        sentences.append(merged)
                        seen_sentence_ids.add(sentence_id)
                        continue
                    seen_sentence_ids.add(sentence_id)
                    existing_sentence = current_sentences[sentence_id]
                    merged = _record_data(existing_sentence, ("texto", "audio", "orden"))
                    merged["enunciado_union_id"] = sentence_id
                    if solution is None:
                        existing_solution = getattr(existing_sentence, "solucion", None)
                        if existing_solution:
                            solution = {
                                "personaje": existing_solution.personaje_id,
                                "ocupacion": existing_solution.ocupacion_id,
                                "lugar": existing_solution.lugar_id,
                                "pais": existing_solution.pais_id,
                                "explicacion_es": existing_solution.explicacion_es,
                            }
                    merged.update(sentence_data)
                else:
                    missing = [key for key in ("texto", "orden") if key not in sentence_data]
                    if missing:
                        raise serializers.ValidationError(
                            {"unir_lineas.enunciados": f"Faltan campos requeridos: {', '.join(missing)}."}
                        )
                    merged = sentence_data
                    merged["audio"] = sentence_data.get("audio")
                if solution is not None:
                    merged["solucion"] = solution
                sentences.append(merged)
        elif current:
            sentences = []
            for item in current.enunciados.all():
                solution = getattr(item, "solucion", None)
                solution_data = None
                if solution:
                    solution_data = {
                        "personaje": solution.personaje_id,
                        "ocupacion": solution.ocupacion_id,
                        "lugar": solution.lugar_id,
                        "pais": solution.pais_id,
                        "explicacion_es": solution.explicacion_es,
                    }
                sentences.append({
                    "enunciado_union_id": item.pk,
                    "texto": item.texto,
                    "audio": item.audio_id,
                    "orden": item.orden,
                    "solucion": solution_data,
                })
        else:
            sentences = []
        if not sentences:
            raise serializers.ValidationError({"unir_lineas.enunciados": "Debe existir al menos un enunciado."})
        _validate_unique_order(sentences, "unir_lineas.enunciados")

        allowed_audio_ids = {item["audio_id"] for item in submitted_audios if "audio_id" in item}
        if instance:
            allowed_audio_ids.update(instance.audios.values_list("audio_id", flat=True))
        used_elements = {field: set() for field in ("personaje", "ocupacion", "lugar", "pais")}
        for sentence in sentences:
            if sentence.get("audio") and sentence["audio"] not in allowed_audio_ids:
                raise serializers.ValidationError(
                    {"unir_lineas.enunciados": "El audio debe pertenecer al mismo ejercicio."}
                )
            solution = sentence.get("solucion")
            if not solution:
                raise serializers.ValidationError(
                    {"unir_lineas.enunciados": "Cada enunciado debe tener una solución."}
                )
            if not solution.get("pais") and not (solution.get("ocupacion") and solution.get("lugar")):
                raise serializers.ValidationError(
                    {"unir_lineas.enunciados": "Cada solución debe indicar un país o bien ocupación y lugar."}
                )
            for field, category in (
                ("personaje", ElementoUnion.Categoria.PERSONAJE),
                ("ocupacion", ElementoUnion.Categoria.OCUPACION),
                ("lugar", ElementoUnion.Categoria.LUGAR),
                ("pais", ElementoUnion.Categoria.PAIS),
            ):
                ref_id = solution.get(field)
                if ref_id is None:
                    continue
                element = elements_by_id.get(ref_id)
                if element is None or element["categoria"] != category:
                    raise serializers.ValidationError(
                        {"unir_lineas.enunciados": f"La referencia {field} no existe o tiene una categoría incorrecta."}
                    )
                if ref_id in used_elements[field]:
                    raise serializers.ValidationError(
                        {"unir_lineas.enunciados": f"El elemento {field} ya está asociado a otro enunciado."}
                    )
                used_elements[field].add(ref_id)
        data["_effective_elements"] = elements
        data["_effective_sentences"] = sentences

    def _validate_busqueda(self, data):
        instance = self.instance
        current = getattr(instance, "busqueda_objetos", None) if instance else None
        _required_config_fields(data, ("escena_recurso", "objetos") if not current else (), "busqueda_objetos")
        if not data.get("escena_recurso", getattr(current, "escena_recurso", None)):
            raise serializers.ValidationError({"busqueda_objetos.escena_recurso": "Este campo no puede estar vacío."})
        if "objetos" in data:
            objects = _merge_collection(
                current.objetos.all() if current else [], data["objetos"], "objeto_id",
                ("nombre", "pista", "recurso_visual", "x", "y", "ancho", "alto", "orden"),
                "busqueda_objetos.objetos",
                required_fields=("nombre", "x", "y", "ancho", "alto", "orden"),
                allow_new_ids=True,
                model=ObjetoBuscable,
            )
        elif current:
            fields = ("nombre", "pista", "recurso_visual", "x", "y", "ancho", "alto", "orden")
            objects = [_record_data(item, fields) | {"objeto_id": item.pk}
                       for item in current.objetos.all()]
        else:
            objects = []
        if not objects:
            raise serializers.ValidationError({"busqueda_objetos.objetos": "Debe existir al menos un objeto."})
        _validate_unique_order(objects, "busqueda_objetos.objetos")
        for obj in objects:
            x, y = Decimal(obj["x"]), Decimal(obj["y"])
            width, height = Decimal(obj["ancho"]), Decimal(obj["alto"])
            if x < 0 or y < 0 or width <= 0 or height <= 0 or x + width > 1 or y + height > 1:
                raise serializers.ValidationError(
                    {"busqueda_objetos.objetos": "Cada región debe tener dimensiones positivas y estar dentro de la escena (0-1)."}
                )
        data["_effective_objects"] = objects

    def _write_sopa(self, exercise, data):
        data = dict(data)
        words = data.pop("_effective_words")
        data.pop("palabras", None)
        config, _ = SopaDeLetras.objects.get_or_create(ejercicio=exercise, defaults=data)
        if config.pk and config.filas:
            for key, value in data.items():
                setattr(config, key, value)
            config.save()
        self._sync_collection(
            config.palabras, words, PalabraSopaDeLetras, "palabra_id", "sopa",
            ("palabra", "traduccion", "pista", "recurso_visual", "orden", "fila_inicio",
             "columna_inicio", "fila_fin", "columna_fin"),
        )

    def _write_unir(self, exercise, data):
        data = dict(data)
        elements = data.pop("_effective_elements")
        sentences = data.pop("_effective_sentences")
        data.pop("elementos", None)
        data.pop("enunciados", None)
        config, created = UnirConLineas.objects.get_or_create(
            ejercicio=exercise, defaults={"mezclar_elementos": data.get("mezclar_elementos", True)}
        )
        if not created and "mezclar_elementos" in data:
            config.mezclar_elementos = data["mezclar_elementos"]
            config.save(update_fields=("mezclar_elementos",))
        submitted_element_ids = [
            item["elemento_id"] for item in elements if item.get("elemento_id")
        ]
        config.elementos.exclude(pk__in=submitted_element_ids).delete()
        self._sync_collection(
            config.elementos, elements, ElementoUnion, "elemento_id", "ejercicio_union",
            ("categoria", "contenido", "traduccion", "recurso_visual", "orden"),
        )
        self._sync_sentences(config, sentences)

    def _sync_sentences(self, config, sentences):
        existing = {item.pk: item for item in config.enunciados.all()}
        retained = []
        for submitted in sentences:
            data = dict(submitted)
            item_id = data.pop("enunciado_union_id", None)
            solution = data.pop("solucion")
            if item_id and item_id in existing:
                sentence = existing[item_id]
                for key, value in data.items():
                    setattr(sentence, f"{key}_id" if key == "audio" else key, value)
                sentence.save()
            else:
                sentence = EnunciadoUnion.objects.create(
                    ejercicio_union=config, **{
                        f"{key}_id" if key == "audio" else key: value
                        for key, value in data.items()
                    }, **({"enunciado_union_id": item_id} if item_id else {})
                )
            retained.append(sentence.pk)
            solution_values = {
                "personaje_id": solution["personaje"],
                "ocupacion_id": solution.get("ocupacion"),
                "lugar_id": solution.get("lugar"),
                "pais_id": solution.get("pais"),
                "explicacion_es": solution.get("explicacion_es", ""),
            }
            SolucionEnunciadoUnion.objects.update_or_create(
                enunciado=sentence, defaults=solution_values
            )
        config.enunciados.exclude(pk__in=retained).delete()

    @staticmethod
    def _sync_collection(manager, values, model, id_field, parent_field, fields, delete_missing=True):
        existing = {item.pk: item for item in manager.all()}
        retained = []
        for submitted in values:
            data = dict(submitted)
            item_id = data.pop(id_field, None)
            if item_id and item_id in existing:
                item = existing[item_id]
                for key, value in data.items():
                    setattr(item, key, value)
                item.save()
            else:
                item = model.objects.create(
                    **{parent_field: manager.instance},
                    **({id_field: item_id} if item_id else {}),
                    **data,
                )
            retained.append(item.pk)
        if delete_missing:
            manager.exclude(pk__in=retained).delete()
        return retained

    def _write_busqueda(self, exercise, data):
        data = dict(data)
        objects = data.pop("_effective_objects")
        data.pop("objetos", None)
        config, created = BusquedaObjetos.objects.get_or_create(
            ejercicio=exercise, defaults={"escena_recurso": data.get("escena_recurso", "")}
        )
        if not created and "escena_recurso" in data:
            config.escena_recurso = data["escena_recurso"]
            config.save(update_fields=("escena_recurso",))
        self._sync_collection(
            config.objetos, objects, ObjetoBuscable, "objeto_id", "busqueda",
            ("nombre", "pista", "recurso_visual", "x", "y", "ancho", "alto", "orden"),
        )

    @transaction.atomic
    def create(self, validated_data):
        activity_data = {
            field: validated_data.pop(field)
            for field in ("sopa_letras", "unir_lineas", "busqueda_objetos")
            if field in validated_data
        }
        options = validated_data.pop("opciones", [])
        audios = validated_data.pop("audios", [])
        exercise = Ejercicio.objects.create(**validated_data)
        self._write_root_collection(exercise, options, OpcionInputSerializer, "opcion_id", "opciones")
        self._write_root_collection(exercise, audios, AudioInputSerializer, "audio_id", "audios")
        if "sopa_letras" in activity_data:
            self._write_sopa(exercise, activity_data["sopa_letras"])
        if "unir_lineas" in activity_data:
            self._write_unir(exercise, activity_data["unir_lineas"])
        if "busqueda_objetos" in activity_data:
            self._write_busqueda(exercise, activity_data["busqueda_objetos"])
        return exercise

    @transaction.atomic
    def update(self, instance, validated_data):
        if instance.intentos.exists():
            from .serializers import ExerciseHasAttempts
            raise ExerciseHasAttempts()
        activity_data = {
            field: validated_data.pop(field)
            for field in ("sopa_letras", "unir_lineas", "busqueda_objetos")
            if field in validated_data
        }
        options = validated_data.pop("opciones", None)
        audios = validated_data.pop("audios", None)
        for attribute, value in validated_data.items():
            setattr(instance, attribute, value)
        if validated_data:
            instance.save()
        if options is not None:
            self._write_root_collection(instance, options, OpcionInputSerializer, "opcion_id", "opciones")
        if audios is not None:
            self._write_root_collection(instance, audios, AudioInputSerializer, "audio_id", "audios")
        if "sopa_letras" in activity_data:
            self._write_sopa(instance, activity_data["sopa_letras"])
        if "unir_lineas" in activity_data:
            self._write_unir(instance, activity_data["unir_lineas"])
        if "busqueda_objetos" in activity_data:
            self._write_busqueda(instance, activity_data["busqueda_objetos"])
        return instance

    def _write_root_collection(self, exercise, rows, input_serializer, id_field, relation_name):
        model = exercise._meta.get_field(relation_name).related_model
        existing = {item.pk: item for item in getattr(exercise, relation_name).all()}
        for submitted in rows:
            data = dict(submitted)
            item_id = data.pop(id_field, None)
            if item_id and item_id in existing:
                item = existing[item_id]
                for key, value in data.items():
                    setattr(item, key, value)
                item.save()
            else:
                model.objects.create(
                    ejercicio=exercise,
                    **({id_field: item_id} if item_id else {}),
                    **data,
                )

    def to_representation(self, instance):
        return EjercicioAdminReadSerializer(instance, context=self.context).data


class EjercicioAdminReadSerializer(serializers.ModelSerializer):
    opciones = OpcionAdminOutputSerializer(many=True, read_only=True)
    audios = AudioAdminOutputSerializer(many=True, read_only=True)
    sopa_letras = SopaDeLetrasSerializer(read_only=True)
    unir_lineas = UnirConLineasAdminSerializer(read_only=True)
    busqueda_objetos = BusquedaObjetosAdminSerializer(read_only=True)

    class Meta:
        model = Ejercicio
        fields = (
            "ejercicio_id", "nivel", "tipo", "orden", "enunciado", "frases_objetivo",
            "instruccion",
            "recompensa_soles", "obligatorio", "contenido", "idioma", "introduccion_titulo",
            "introduccion_contenido", "objetivo_aprendizaje",
            "introduccion_recurso_visual", "opciones", "audios",
            "sopa_letras", "unir_lineas", "busqueda_objetos",
        )