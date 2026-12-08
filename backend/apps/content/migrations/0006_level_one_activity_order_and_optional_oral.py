from django.db import migrations


def _set_exercise_order(exercise, order):
    exercise.orden = order
    exercise.save(update_fields=("orden",))


def _reorder_activities(apps, schema_editor, matching_order, word_search_order):
    Nivel = apps.get_model("content", "Nivel")
    Ejercicio = apps.get_model("content", "Ejercicio")
    database = schema_editor.connection.alias

    level = Nivel.objects.using(database).filter(numero=1).first()
    if not level:
        return

    exercises = Ejercicio.objects.using(database).filter(nivel=level)
    matching = exercises.filter(tipo="UNIR_CON_LINEAS").first()
    word_search = exercises.filter(tipo="SOPA_DE_LETRAS").first()
    if matching and word_search:
        highest_order = exercises.order_by("-orden").values_list("orden", flat=True).first() or 0
        _set_exercise_order(matching, highest_order + 1)
        _set_exercise_order(word_search, highest_order + 2)
        _set_exercise_order(word_search, word_search_order)
        _set_exercise_order(matching, matching_order)


def forwards(apps, schema_editor):
    _reorder_activities(apps, schema_editor, matching_order=3, word_search_order=2)

    Nivel = apps.get_model("content", "Nivel")
    Ejercicio = apps.get_model("content", "Ejercicio")
    database = schema_editor.connection.alias
    level = Nivel.objects.using(database).filter(numero=1).first()
    if not level:
        return

    oral_exercises = Ejercicio.objects.using(database).filter(
        nivel=level,
        tipo="ORAL",
    ).order_by("orden")
    for index, exercise in enumerate(oral_exercises):
        required = index == 0
        if exercise.obligatorio != required:
            exercise.obligatorio = required
            exercise.save(update_fields=("obligatorio",))


def backwards(apps, schema_editor):
    _reorder_activities(apps, schema_editor, matching_order=2, word_search_order=3)

    Nivel = apps.get_model("content", "Nivel")
    Ejercicio = apps.get_model("content", "Ejercicio")
    database = schema_editor.connection.alias
    level = Nivel.objects.using(database).filter(numero=1).first()
    if level:
        Ejercicio.objects.using(database).filter(
            nivel=level,
            tipo="ORAL",
        ).update(obligatorio=True)


class Migration(migrations.Migration):

    dependencies = [
        ("content", "0005_ejercicio_frases_objetivo"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
