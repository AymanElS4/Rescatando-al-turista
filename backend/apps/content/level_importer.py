"""Importer for level exercise documents (JSON).

The exercises of the levels 3-6 live in editable JSON documents
(``content_data/level_<n>.json``). This module validates a document and
loads it into the database idempotently (re-running it updates the rows
instead of duplicating them). SELECCION exercises (guide answers to the tourist)
carry an ``opciones`` list with exactly one ``es_correcta`` option. It never talks to a specific database: it
uses whichever database Django is configured with.
"""
import json
import random
import re
import string
from decimal import Decimal, InvalidOperation
from pathlib import Path

from django.db import transaction

from .models import (
    BusquedaObjetos,
    Ejercicio,
    ElementoUnion,
    EnunciadoUnion,
    Nivel,
    ObjetoBuscable,
    Opcion,
    PalabraSopaDeLetras,
    SolucionEnunciadoUnion,
    SopaDeLetras,
    UnirConLineas,
)

CONTENT_DIR = Path(__file__).resolve().parent / "content_data"
WORD_RE = re.compile(r"^[A-Z]+$")
DIRECTIONS = ((0, 1), (1, 0), (1, 1), (0, -1), (-1, 0), (-1, -1), (1, -1), (-1, 1))
PRIMARY_DIRECTIONS = DIRECTIONS[:3]
TYPE_KEYS = {
    Ejercicio.Tipo.BUSCAR_OBJETOS: "busqueda",
    Ejercicio.Tipo.UNIR_CON_LINEAS: "union",
    Ejercicio.Tipo.SOPA_DE_LETRAS: "sopa",
}


class LevelContentError(Exception):
    """Raised when a level document is invalid or cannot be imported."""


def default_path(level_number):
    return CONTENT_DIR / f"level_{level_number}.json"


def load_document(path):
    path = Path(path)
    if not path.exists():
        raise LevelContentError(f"No existe el archivo: {path}")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise LevelContentError(f"JSON inválido en {path}: {exc}") from exc


# ----------------------------------------------------------------- validation
def _decimal(value, label):
    try:
        number = Decimal(str(value)).quantize(Decimal("0.00001"))
    except (InvalidOperation, ValueError) as exc:
        raise LevelContentError(f"{label}: valor numérico inválido ({value!r}).") from exc
    return number


def _validate_rect(rect, label):
    x, y = _decimal(rect["x"], f"{label}.x"), _decimal(rect["y"], f"{label}.y")
    w, h = _decimal(rect["ancho"], f"{label}.ancho"), _decimal(rect["alto"], f"{label}.alto")
    if x < 0 or y < 0 or w <= 0 or h <= 0 or x + w > 1 or y + h > 1:
        raise LevelContentError(f"{label}: el rectángulo debe estar dentro de 0..1 (x+ancho<=1, y+alto<=1).")
    return x, y, w, h


def validate_document(data):
    """Validate the whole document and return it. Raises LevelContentError."""
    if not isinstance(data, dict) or "nivel" not in data or "ejercicios" not in data:
        raise LevelContentError("El documento debe tener las claves 'nivel' y 'ejercicios'.")
    nivel = data["nivel"]
    for key in ("numero", "titulo"):
        if key not in nivel:
            raise LevelContentError(f"nivel.{key} es obligatorio.")
    if len(nivel["titulo"]) > 120:
        raise LevelContentError("nivel.titulo supera 120 caracteres.")
    orders = set()
    valid_types = {value for value, _ in Ejercicio.Tipo.choices}
    for exercise in data["ejercicios"]:
        order = exercise.get("orden")
        label = f"ejercicio {order}"
        if not isinstance(order, int) or order in orders:
            raise LevelContentError(f"{label}: 'orden' debe ser un entero único.")
        orders.add(order)
        tipo = exercise.get("tipo")
        if tipo not in valid_types:
            raise LevelContentError(f"{label}: tipo desconocido ({tipo!r}).")
        if not exercise.get("enunciado"):
            raise LevelContentError(f"{label}: 'enunciado' es obligatorio.")
        key = TYPE_KEYS.get(tipo)
        if key and key not in exercise:
            raise LevelContentError(f"{label}: falta el bloque '{key}' para el tipo {tipo}.")
        if tipo == Ejercicio.Tipo.ORAL and not exercise.get("frases_objetivo"):
            raise LevelContentError(f"{label}: un ejercicio ORAL requiere 'frases_objetivo'.")
        if tipo == Ejercicio.Tipo.SELECCION:
            _validate_selection(exercise, label)
        if tipo == Ejercicio.Tipo.BUSCAR_OBJETOS:
            _validate_search(exercise, label)
        elif tipo == Ejercicio.Tipo.UNIR_CON_LINEAS:
            _validate_union(exercise["union"], label)
        elif tipo == Ejercicio.Tipo.SOPA_DE_LETRAS:
            _validate_soup(exercise["sopa"], label)
    return data


def _validate_selection(exercise, label):
    """A SELECCION exercise needs >= 2 written options and exactly one correct."""
    options = exercise.get("opciones")
    if not isinstance(options, list) or len(options) < 2:
        raise LevelContentError(f"{label}: un ejercicio SELECCION requiere al menos 2 'opciones'.")
    texts = []
    for index, option in enumerate(options, start=1):
        text = (option.get("texto") or "").strip() if isinstance(option, dict) else ""
        if not text:
            raise LevelContentError(f"{label}: la opción {index} no tiene 'texto'.")
        texts.append(text)
    if len(set(texts)) != len(texts):
        raise LevelContentError(f"{label}: las opciones tienen 'texto' repetido.")
    correct = [option for option in options if option.get("es_correcta") is True]
    if len(correct) != 1:
        raise LevelContentError(f"{label}: debe haber exactamente 1 opción con es_correcta=true.")


def _validate_search(exercise, label):
    block = exercise["busqueda"]
    if not block.get("escena_recurso"):
        raise LevelContentError(f"{label}: busqueda.escena_recurso es obligatorio.")
    objeto = block.get("objeto")
    if not isinstance(objeto, dict):
        raise LevelContentError(
            f"{label}: busqueda.objeto debe ser UN solo objeto (el correcto); "
            "los señuelos van en contenido.senuelos."
        )
    _validate_rect(objeto, f"{label}.busqueda.objeto")
    for index, decoy in enumerate(exercise.get("contenido", {}).get("senuelos", []), start=1):
        _validate_rect(decoy, f"{label}.contenido.senuelos[{index}]")


def _validate_union(block, label):
    pairs = block.get("pares") or []
    if len(pairs) < 2:
        raise LevelContentError(f"{label}: unir requiere al menos 2 pares.")
    orders = [pair.get("orden") for pair in pairs]
    if len(set(orders)) != len(orders):
        raise LevelContentError(f"{label}: los pares tienen 'orden' repetido.")
    for pair in pairs:
        for side in ("izquierda", "derecha"):
            content = pair.get(side, {}).get("contenido", "")
            if not content or len(content) > 120:
                raise LevelContentError(f"{label}: par {pair.get('orden')} {side} sin contenido o >120 caracteres.")
        if not pair.get("enunciado"):
            raise LevelContentError(f"{label}: par {pair.get('orden')} sin 'enunciado'.")


def _validate_soup(block, label):
    words = block.get("palabras") or []
    if not words:
        raise LevelContentError(f"{label}: la sopa necesita palabras.")
    rows, cols = block.get("filas"), block.get("columnas")
    if not isinstance(rows, int) or not isinstance(cols, int):
        raise LevelContentError(f"{label}: 'filas' y 'columnas' son obligatorias.")
    for word in words:
        text = word.get("palabra", "")
        if not WORD_RE.match(text) or len(text) > 40:
            raise LevelContentError(
                f"{label}: la palabra {text!r} debe contener solo letras A-Z sin espacios "
                "(use contenido.etiquetas para mostrarla con espacios o tildes)."
            )
        if len(text) > max(rows, cols):
            raise LevelContentError(f"{label}: la palabra {text} no cabe en la matriz {rows}x{cols}.")
    matrix = block.get("matriz")
    if matrix:
        if len(matrix) != rows or any(len(row) != cols for row in matrix):
            raise LevelContentError(f"{label}: 'matriz' no coincide con filas/columnas.")


# ----------------------------------------------------------- soup generation
def build_soup(block):
    """Return (matrix, placements). Deterministic for a given seed."""
    rows, cols = block["filas"], block["columnas"]
    words = [word["palabra"].upper() for word in block["palabras"]]
    matrix = block.get("matriz")
    if matrix:
        return [[cell.upper() for cell in row] for row in matrix], _locate_words(matrix, words)

    rng = random.Random(str(block.get("semilla") or "soup"))
    for _ in range(200):
        grid = [[""] * cols for _ in range(rows)]
        placements, ok = [], True
        for word in sorted(words, key=len, reverse=True):
            spot = _place(grid, word, rows, cols, rng)
            if spot is None:
                ok = False
                break
            placements.append(spot)
        if ok:
            by_word = {p["palabra"]: p for p in placements}
            for r in range(rows):
                for c in range(cols):
                    if not grid[r][c]:
                        grid[r][c] = rng.choice(string.ascii_uppercase)
            return grid, [by_word[w] for w in words]
    raise LevelContentError("No se pudo generar la sopa de letras; aumente filas/columnas.")


def _place(grid, word, rows, cols, rng):
    for pool in (PRIMARY_DIRECTIONS, DIRECTIONS):
        for _ in range(300):
            dr, dc = rng.choice(pool)
            r0, c0 = rng.randrange(rows), rng.randrange(cols)
            r1, c1 = r0 + dr * (len(word) - 1), c0 + dc * (len(word) - 1)
            if not (0 <= r1 < rows and 0 <= c1 < cols):
                continue
            cells = [(r0 + dr * i, c0 + dc * i) for i in range(len(word))]
            if all(grid[r][c] in ("", word[i]) for i, (r, c) in enumerate(cells)):
                for i, (r, c) in enumerate(cells):
                    grid[r][c] = word[i]
                return {"palabra": word, "fila_inicio": r0, "columna_inicio": c0, "fila_fin": r1, "columna_fin": c1}
    return None


def _locate_words(matrix, words):
    rows, cols = len(matrix), len(matrix[0])
    found = []
    for word in words:
        spot = None
        for r in range(rows):
            for c in range(cols):
                for dr, dc in DIRECTIONS:
                    r1, c1 = r + dr * (len(word) - 1), c + dc * (len(word) - 1)
                    if 0 <= r1 < rows and 0 <= c1 < cols and all(
                        matrix[r + dr * i][c + dc * i].upper() == word[i] for i in range(len(word))
                    ):
                        spot = {"palabra": word, "fila_inicio": r, "columna_inicio": c, "fila_fin": r1, "columna_fin": c1}
                        break
                if spot:
                    break
            if spot:
                break
        if spot is None:
            raise LevelContentError(f"La palabra {word} no aparece en la matriz proporcionada.")
        found.append(spot)
    return found


# -------------------------------------------------------------------- import
@transaction.atomic
def import_level(data, *, dry_run=False):
    """Create or update a level from a validated document. Returns a summary dict."""
    validate_document(data)
    info = data["nivel"]
    summary = {"nivel": info["numero"], "ejercicios": len(data["ejercicios"]), "dry_run": dry_run}
    if dry_run:
        for exercise in data["ejercicios"]:
            if exercise["tipo"] == Ejercicio.Tipo.SOPA_DE_LETRAS:
                build_soup(exercise["sopa"])
        return summary

    level, _ = Nivel.objects.update_or_create(
        numero=info["numero"],
        defaults={"titulo": info["titulo"], "descripcion": info.get("descripcion", "")},
    )
    orders = set()
    for exercise in data["ejercicios"]:
        orders.add(exercise["orden"])
        instance = _upsert_exercise(level, exercise)
        tipo = exercise["tipo"]
        if tipo == Ejercicio.Tipo.BUSCAR_OBJETOS:
            _import_search(instance, exercise["busqueda"])
        elif tipo == Ejercicio.Tipo.UNIR_CON_LINEAS:
            _import_union(instance, exercise["union"])
        elif tipo == Ejercicio.Tipo.SOPA_DE_LETRAS:
            _import_soup(instance, exercise["sopa"])
        elif tipo == Ejercicio.Tipo.SELECCION:
            _import_selection(instance, exercise["opciones"])
    # Exercises that are not part of the document stop being mandatory (kept for history).
    Ejercicio.objects.filter(nivel=level).exclude(orden__in=orders).update(obligatorio=False)
    return summary


def _upsert_exercise(level, exercise):
    existing = Ejercicio.objects.filter(nivel=level, orden=exercise["orden"]).first()
    if existing and existing.tipo != exercise["tipo"] and existing.intentos.exists():
        raise LevelContentError(
            f"El ejercicio {exercise['orden']} del nivel {level.numero} ya existe como "
            f"{existing.tipo} y tiene intentos registrados; no se puede cambiar su tipo."
        )
    defaults = {
        "tipo": exercise["tipo"],
        "enunciado": exercise["enunciado"],
        "instruccion": exercise.get("instruccion", ""),
        "idioma": exercise.get("idioma", "en"),
        "obligatorio": exercise.get("obligatorio", True),
        "recompensa_soles": exercise.get("recompensa_soles", 10),
        "frases_objetivo": exercise.get("frases_objetivo", []),
        "contenido": _exercise_content(exercise),
        "objetivo_aprendizaje": exercise.get("objetivo_aprendizaje", ""),
        "introduccion_titulo": exercise.get("introduccion_titulo", ""),
        "introduccion_contenido": exercise.get("introduccion_contenido", ""),
        "introduccion_recurso_visual": exercise.get("introduccion_recurso_visual", ""),
    }
    instance, _ = Ejercicio.objects.update_or_create(nivel=level, orden=exercise["orden"], defaults=defaults)
    return instance


def _exercise_content(exercise):
    """Content stored in Ejercicio.contenido.

    For searches the target rectangle is copied into ``contenido.objetivo`` so the
    frontend can draw the clickable zone from the same document (the API does not
    expose the rectangle of the ObjetoBuscable itself).
    """
    content = dict(exercise.get("contenido", {}))
    if exercise["tipo"] == "BUSCAR_OBJETOS" and "busqueda" in exercise:
        obj = exercise["busqueda"]["objeto"]
        content["objetivo"] = {key: float(obj[key]) for key in ("x", "y", "ancho", "alto")}
    return content


def _import_search(exercise, block):
    exercise.opciones.all().delete()
    search, _ = BusquedaObjetos.objects.update_or_create(
        ejercicio=exercise, defaults={"escena_recurso": block["escena_recurso"]}
    )
    obj = block["objeto"]
    x, y, w, h = _validate_rect(obj, "objeto")
    ObjetoBuscable.objects.update_or_create(
        busqueda=search,
        orden=obj.get("orden", 1),
        defaults={
            "nombre": obj["nombre"],
            "pista": obj.get("pista", ""),
            "recurso_visual": obj.get("recurso_visual", ""),
            "x": x, "y": y, "ancho": w, "alto": h,
        },
    )
    ObjetoBuscable.objects.filter(busqueda=search).exclude(orden=obj.get("orden", 1)).delete()


def _import_union(exercise, block):
    matching, _ = UnirConLineas.objects.update_or_create(
        ejercicio=exercise, defaults={"mezclar_elementos": block.get("mezclar_elementos", True)}
    )
    orders = []
    for pair in block["pares"]:
        order = pair["orden"]
        orders.append(order)
        left, right = pair["izquierda"], pair["derecha"]
        person, _ = ElementoUnion.objects.update_or_create(
            ejercicio_union=matching, categoria=ElementoUnion.Categoria.PERSONAJE, orden=order,
            defaults={"contenido": left["contenido"], "traduccion": left.get("traduccion", ""),
                      "recurso_visual": left.get("recurso_visual", "")},
        )
        target, _ = ElementoUnion.objects.update_or_create(
            ejercicio_union=matching, categoria=ElementoUnion.Categoria.PAIS, orden=order,
            defaults={"contenido": right["contenido"], "traduccion": right.get("traduccion", ""),
                      "recurso_visual": right.get("recurso_visual", "")},
        )
        statement, _ = EnunciadoUnion.objects.update_or_create(
            ejercicio_union=matching, orden=order, defaults={"texto": pair["enunciado"]}
        )
        SolucionEnunciadoUnion.objects.update_or_create(
            enunciado=statement,
            defaults={"personaje": person, "ocupacion": None, "lugar": None, "pais": target,
                      "explicacion_es": pair.get("explicacion_es", "")},
        )
    EnunciadoUnion.objects.filter(ejercicio_union=matching).exclude(orden__in=orders).delete()
    ElementoUnion.objects.filter(ejercicio_union=matching).exclude(orden__in=orders).delete()


def _import_soup(exercise, block):
    matrix, placements = build_soup(block)
    soup, _ = SopaDeLetras.objects.update_or_create(
        ejercicio=exercise,
        defaults={"filas": block["filas"], "columnas": block["columnas"], "matriz": matrix},
    )
    orders = []
    for order, (word, spot) in enumerate(zip(block["palabras"], placements), start=1):
        orders.append(order)
        PalabraSopaDeLetras.objects.update_or_create(
            sopa=soup, orden=order,
            defaults={
                "palabra": word["palabra"].upper(),
                "traduccion": word.get("traduccion", ""),
                "pista": word.get("pista", ""),
                "recurso_visual": word.get("recurso_visual", ""),
                "fila_inicio": spot["fila_inicio"], "columna_inicio": spot["columna_inicio"],
                "fila_fin": spot["fila_fin"], "columna_fin": spot["columna_fin"],
            },
        )
    PalabraSopaDeLetras.objects.filter(sopa=soup).exclude(orden__in=orders).delete()


def _import_selection(exercise, options):
    """Upsert the options of a SELECCION exercise by text.

    Options that are no longer in the document are deleted only when no attempt
    used them (IntentoSeleccion protects them); otherwise the import stops with a
    clear error instead of touching the history of the players.
    """
    texts = []
    for option in options:
        text = option["texto"].strip()
        texts.append(text)
        Opcion.objects.update_or_create(
            ejercicio=exercise, texto=text,
            defaults={
                "es_correcta": bool(option.get("es_correcta", False)),
                "explicacion_es": option.get("explicacion_es", ""),
            },
        )
    for stale in Opcion.objects.filter(ejercicio=exercise).exclude(texto__in=texts):
        if stale.intentos_seleccion.exists():
            raise LevelContentError(
                f"La opción {stale.texto[:40]!r} del ejercicio {exercise.orden} ya fue usada en intentos; "
                "no se puede eliminar. Conserve esa opción en el documento o cree un ejercicio nuevo."
            )
        stale.delete()
