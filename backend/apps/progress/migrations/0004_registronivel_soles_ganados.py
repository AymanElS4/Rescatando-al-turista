from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("progress", "0003_intento_es_correcto_intento_respuestas_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="registronivel",
            name="soles_ganados",
            field=models.PositiveIntegerField(default=0),
        ),
    ]
