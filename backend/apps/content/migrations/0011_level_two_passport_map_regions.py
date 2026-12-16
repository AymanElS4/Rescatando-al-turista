from decimal import Decimal
import re

from django.db import migrations


MAP_PASSPORT_REGIONS = {
    "blue": (Decimal("0.05000"), Decimal("0.58000"), Decimal("0.15000"), Decimal("0.20000")),
    "yellow": (Decimal("0.59000"), Decimal("0.35000"), Decimal("0.15000"), Decimal("0.20000")),
    "red": (Decimal("0.80000"), Decimal("0.74000"), Decimal("0.16000"), Decimal("0.20000")),
}


def forwards(apps, schema_editor):
    Nivel = apps.get_model("content", "Nivel")
    Ejercicio = apps.get_model("content", "Ejercicio")
    BusquedaObjetos = apps.get_model("content", "BusquedaObjetos")
    ObjetoBuscable = apps.get_model("content", "ObjetoBuscable")

    level = Nivel.objects.filter(numero=2).first()
    if not level:
        return
    exercise = Ejercicio.objects.filter(nivel=level, orden=1, tipo="BUSCAR_OBJETOS").first()
    if not exercise:
        return

    match = re.search(r"\b(blue|yellow|red)\b", exercise.enunciado or "", re.IGNORECASE)
    color = match.group(1).lower() if match else "blue"
    x, y, ancho, alto = MAP_PASSPORT_REGIONS[color]

    exercise.enunciado = f"Find the tourist's {color} passport around the hotel reception."
    exercise.instruccion = "Busca por el mapa y selecciona el pasaporte que menciona el turista."
    exercise.save(update_fields=("enunciado", "instruccion"))

    search = BusquedaObjetos.objects.filter(ejercicio=exercise).first()
    if not search:
        return
    search.escena_recurso = "hotel-reception-map"
    search.save(update_fields=("escena_recurso",))

    ObjetoBuscable.objects.filter(busqueda=search, orden=1).update(
        pista="Busca el pasaporte por toda la recepción del hotel.",
        x=x,
        y=y,
        ancho=ancho,
        alto=alto,
    )


class Migration(migrations.Migration):
    dependencies = [
        ("content", "0010_solucionenunciadounion_pais_and_more"),
    ]

    operations = [
        migrations.RunPython(forwards, migrations.RunPython.noop),
    ]
