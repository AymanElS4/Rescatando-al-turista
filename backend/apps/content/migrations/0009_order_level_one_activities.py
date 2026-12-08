from django.db import migrations


ACTIVITY_ORDER = (
    (1, "BUSCAR_OBJETOS"),
    (2, "SOPA_DE_LETRAS"),
    (3, "UNIR_CON_LINEAS"),
)

REQUIRED_PHRASES = (
    "I recommend you to wear a tanktop.",
    "You should wear a warm jumper.",
)


def forwards(apps, schema_editor):
    Nivel = apps.get_model("content", "Nivel")
    Ejercicio = apps.get_model("content", "Ejercicio")
    database = schema_editor.connection.alias

    level = Nivel.objects.using(database).filter(numero=1).first()
    if not level:
        return

    exercises = list(
        Ejercicio.objects.using(database)
        .filter(nivel=level)
        .order_by("orden")
    )
    targets = []
    for order, exercise_type in ACTIVITY_ORDER:
        exercise = next(
            (item for item in exercises if item.tipo == exercise_type),
            None,
        )
        if exercise:
            targets.append((order, exercise))

    oral_exercises = [item for item in exercises if item.tipo == "ORAL"]
    target_ids = {exercise.pk for _, exercise in targets}
    for offset, phrase in enumerate(REQUIRED_PHRASES, start=4):
        exercise = next(
            (
                item for item in oral_exercises
                if item.pk not in target_ids
                if item.enunciado == phrase
                or phrase in (item.frases_objetivo or [])
            ),
            None,
        )
        if exercise:
            targets.append((offset, exercise))
            target_ids.add(exercise.pk)

    optional_exercises = [
        exercise for exercise in exercises if exercise.pk not in target_ids
    ]
    highest_order = max((exercise.orden for exercise in exercises), default=0)

    for temporary_order, exercise in enumerate(exercises, start=highest_order + 1):
        exercise.orden = temporary_order
        exercise.save(using=database, update_fields=("orden",))

    for order, exercise in targets:
        exercise.orden = order
        exercise.save(using=database, update_fields=("orden",))

    optional_order = 6
    for exercise in optional_exercises:
        exercise.orden = optional_order
        exercise.save(using=database, update_fields=("orden",))
        optional_order += 1


class Migration(migrations.Migration):

    dependencies = [
        ("content", "0008_normalize_level_one_exercises"),
    ]

    operations = [
        migrations.RunPython(forwards, migrations.RunPython.noop),
    ]
