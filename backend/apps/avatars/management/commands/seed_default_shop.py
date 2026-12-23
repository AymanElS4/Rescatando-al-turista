from django.core.management import BaseCommand
from django.db import transaction

from apps.avatars.models import Elemento, Tienda


SHOP_ITEMS = [
    ("head_chullo", "Chullo Andino", "head", 0),
    ("head_none", "Sin gorro", "head", 20),
    ("head_gorra", "Gorra de Guía", "head", 30),
    ("head_montera", "Montera Roja", "head", 50),
    ("head_chullo_dorado", "Chullo Dorado", "head", 100),
    ("head_montera_azul", "Montera Real", "head", 120),
    ("shirt_white", "Polo Blanco", "shirt", 0),
    ("shirt_red", "Polo Guía", "shirt", 30),
    ("shirt_blue", "Polo Cielo", "shirt", 50),
    ("shirt_green", "Polo Selva", "shirt", 60),
    ("shirt_gold", "Polo Inca", "shirt", 100),
    ("pants_blue", "Short Azul", "pants", 0),
    ("pants_khaki", "Short Khaki", "pants", 30),
    ("pants_slate", "Short Negro", "pants", 50),
    ("pants_green", "Short Verde", "pants", 70),
    ("skin_default", "Natural", "skin", 0),
    ("skin_light", "Clara", "skin", 30),
    ("skin_warm", "Cálida", "skin", 30),
    ("skin_deep", "Morena", "skin", 30),
]


class Command(BaseCommand):
    help = "Create the default avatar shop catalog used by the game."

    @transaction.atomic
    def handle(self, *args, **options):
        shop, _ = Tienda.objects.get_or_create(
            nombre="Tienda de personalización",
            defaults={"descripcion": "Atributos para personalizar al guía turístico."},
        )
        for resource_key, name, category, price in SHOP_ITEMS:
            Elemento.objects.update_or_create(
                tienda=shop,
                recurso_visual=resource_key,
                defaults={
                    "nombre": name,
                    "categoria": category,
                    "precio_soles": price,
                },
            )
        self.stdout.write(self.style.SUCCESS(
            f"Avatar shop is ready ({shop.elementos.count()} items)."
        ))
