# Generated for the Rescatando al turista relational model.

import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Nivel",
            fields=[
                ("nivel_id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("numero", models.SmallIntegerField(unique=True)),
                ("titulo", models.CharField(max_length=120)),
                ("descripcion", models.TextField(blank=True)),
            ],
            options={"ordering": ("numero",)},
        ),
        migrations.CreateModel(
            name="Ejercicio",
            fields=[
                ("ejercicio_id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("tipo", models.CharField(choices=[("SELECCION", "Selección"), ("TEXTO_ALTERNATIVO", "Texto alternativo"), ("ORAL", "Oral")], max_length=30)),
                ("orden", models.SmallIntegerField()),
                ("enunciado", models.TextField()),
                ("instruccion", models.TextField(blank=True)),
                ("obligatorio", models.BooleanField(default=True)),
                ("idioma", models.CharField(default="es", max_length=10)),
                ("nivel", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="ejercicios", to="content.nivel")),
            ],
            options={
                "ordering": ("orden",),
                "constraints": [models.UniqueConstraint(fields=("nivel", "orden"), name="unique_ejercicio_nivel_orden")],
            },
        ),
        migrations.CreateModel(
            name="Opcion",
            fields=[
                ("opcion_id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("texto", models.TextField()),
                ("es_correcta", models.BooleanField(default=False)),
                ("explicacion_es", models.TextField(blank=True)),
                ("ejercicio", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="opciones", to="content.ejercicio")),
            ],
        ),
        migrations.CreateModel(
            name="AudioMaterial",
            fields=[
                ("audio_id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("ruta_recurso", models.CharField(max_length=255)),
                ("formato", models.CharField(max_length=20)),
                ("duracion_segundos", models.DecimalField(decimal_places=2, max_digits=7)),
                ("idioma", models.CharField(default="es", max_length=10)),
                ("ejercicio", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="audios", to="content.ejercicio")),
            ],
        ),
    ]
