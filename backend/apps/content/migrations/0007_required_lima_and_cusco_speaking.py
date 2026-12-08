from django.db import migrations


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

    required_ids = set()
    for phrase in REQUIRED_PHRASES:
        oral_exercises = list(
            Ejercicio.objects.using(database)
            .filter(nivel=level, tipo="ORAL")
            .order_by("orden")
        )
        exercise = next(
            (
                candidate
                for candidate in oral_exercises
                if candidate.enunciado == phrase
                or phrase in candidate.frases_objetivo
            ),
            None,
        )

        if exercise is None:
            last_order = (
                Ejercicio.objects.using(database)
                .filter(nivel=level)
                .order_by("-orden")
                .values_list("orden", flat=True)
                .first()
                or 0
            )
            exercise = Ejercicio.objects.using(database).create(
                nivel_id=level.pk,
                tipo="ORAL",
                orden=last_order + 1,
                enunciado=phrase,
                frases_objetivo=[phrase],
                instruccion="Pronuncia la frase en inglés con claridad.",
                idioma="en",
                obligatorio=True,
            )
        else:
            exercise.enunciado = phrase
            exercise.frases_objetivo = [phrase]
            exercise.instruccion = "Pronuncia la frase en inglés con claridad."
            exercise.idioma = "en"
            exercise.obligatorio = True
            exercise.save(update_fields=(
                "enunciado",
                "frases_objetivo",
                "instruccion",
                "idioma",
                "obligatorio",
            ))

        required_ids.add(exercise.pk)

    Ejercicio.objects.using(database).filter(
        nivel=level,
        tipo="ORAL",
    ).exclude(pk__in=required_ids).update(obligatorio=False)


def backwards(apps, schema_editor):
    Ejercicio = apps.get_model("content", "Ejercicio")
    database = schema_editor.connection.alias
    lima = Ejercicio.objects.using(database).filter(
        nivel__numero=1,
        tipo="ORAL",
        enunciado=REQUIRED_PHRASES[0],
    ).first()
    if not lima:
        return

    Ejercicio.objects.using(database).filter(
        nivel__numero=1,
        tipo="ORAL",
    ).update(obligatorio=False)
    lima.obligatorio = True
    lima.save(update_fields=("obligatorio",))


class Migration(migrations.Migration):

    dependencies = [
        ("content", "0006_level_one_activity_order_and_optional_oral"),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
