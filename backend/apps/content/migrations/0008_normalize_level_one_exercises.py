from django.db import migrations


WORD_SEARCH_GRID = [
    list("SUNSCREEN"),
    list("TAPERUOMA"),
    list("WEATHERND"),
    list("OBLUECITY"),
    list("RCOLDAPRS"),
    list("CLIMAOSTR"),
    list("HOTGUIDEV"),
    list("TSUNNYKPA"),
    list("RAINWARMZ"),
]

WORD_SEARCH_WORDS = [
    {
        "word": "SUNSCREEN",
        "translation": "Bloqueador solar",
        "hint": "Crema para proteger la piel del sol.",
        "start": (0, 0),
        "end": (0, 8),
    },
    {
        "word": "WEATHER",
        "translation": "Clima",
        "hint": "Estado atmosférico del día.",
        "start": (2, 0),
        "end": (2, 6),
    },
    {
        "word": "LIMA",
        "translation": "Ciudad de Lima",
        "hint": "Capital del Perú junto al mar.",
        "start": (5, 1),
        "end": (5, 4),
    },
    {
        "word": "SUNNY",
        "translation": "Soleado",
        "hint": "Día con cielo despejado y mucho sol.",
        "start": (7, 1),
        "end": (7, 5),
    },
]

REQUIRED_PHRASES = (
    "I recommend you to wear a tanktop.",
    "You should wear a warm jumper.",
)


def forwards(apps, schema_editor):
    Nivel = apps.get_model("content", "Nivel")
    Ejercicio = apps.get_model("content", "Ejercicio")
    SopaDeLetras = apps.get_model("content", "SopaDeLetras")
    PalabraSopaDeLetras = apps.get_model("content", "PalabraSopaDeLetras")
    database = schema_editor.connection.alias

    level = Nivel.objects.using(database).filter(numero=1).first()
    if not level:
        return

    required_ids = set()
    for exercise_type in ("BUSCAR_OBJETOS", "SOPA_DE_LETRAS", "UNIR_CON_LINEAS"):
        exercise = (
            Ejercicio.objects.using(database)
            .filter(nivel=level, tipo=exercise_type)
            .order_by("orden")
            .first()
        )
        if exercise:
            required_ids.add(exercise.pk)

    oral_exercises = list(
        Ejercicio.objects.using(database)
        .filter(nivel=level, tipo="ORAL")
        .order_by("orden")
    )
    for phrase in REQUIRED_PHRASES:
        exercise = next(
            (
                candidate
                for candidate in oral_exercises
                if candidate.enunciado == phrase
                or phrase in (candidate.frases_objetivo or [])
            ),
            None,
        )
        if exercise:
            required_ids.add(exercise.pk)

    Ejercicio.objects.using(database).filter(nivel=level).exclude(
        pk__in=required_ids
    ).update(obligatorio=False)
    Ejercicio.objects.using(database).filter(
        pk__in=required_ids
    ).update(obligatorio=True)

    word_search = (
        Ejercicio.objects.using(database)
        .filter(nivel=level, tipo="SOPA_DE_LETRAS")
        .order_by("orden")
        .first()
    )
    if not word_search:
        return

    soup = SopaDeLetras.objects.using(database).filter(
        ejercicio_id=word_search.pk
    ).first()
    if not soup:
        soup = SopaDeLetras.objects.using(database).create(
            ejercicio_id=word_search.pk,
            filas=len(WORD_SEARCH_GRID),
            columnas=len(WORD_SEARCH_GRID[0]),
            matriz=WORD_SEARCH_GRID,
        )
    else:
        soup.filas = len(WORD_SEARCH_GRID)
        soup.columnas = len(WORD_SEARCH_GRID[0])
        soup.matriz = WORD_SEARCH_GRID
        soup.save(update_fields=("filas", "columnas", "matriz"))

    for order, entry in enumerate(WORD_SEARCH_WORDS, start=1):
        word = PalabraSopaDeLetras.objects.using(database).filter(
            sopa_id=soup.pk,
            orden=order,
        ).first()
        values = {
            "palabra": entry["word"],
            "traduccion": entry["translation"],
            "pista": entry["hint"],
            "recurso_visual": "",
            "fila_inicio": entry["start"][0],
            "columna_inicio": entry["start"][1],
            "fila_fin": entry["end"][0],
            "columna_fin": entry["end"][1],
        }
        if word:
            for field, value in values.items():
                setattr(word, field, value)
            word.save(update_fields=tuple(values))
        else:
            PalabraSopaDeLetras.objects.using(database).create(
                sopa_id=soup.pk,
                orden=order,
                **values,
            )

    PalabraSopaDeLetras.objects.using(database).filter(
        sopa_id=soup.pk
    ).exclude(orden__in=range(1, len(WORD_SEARCH_WORDS) + 1)).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("content", "0007_required_lima_and_cusco_speaking"),
    ]

    operations = [
        migrations.RunPython(forwards, migrations.RunPython.noop),
    ]
