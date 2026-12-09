from django.core.management import BaseCommand, CommandError
from django.db import transaction

from apps.content.models import (
    BusquedaObjetos,
    Ejercicio,
    ElementoUnion,
    EnunciadoUnion,
    Nivel,
    ObjetoBuscable,
    PalabraSopaDeLetras,
    SolucionEnunciadoUnion,
    SopaDeLetras,
    UnirConLineas,
)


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

SPEAKING_PHRASES = [
    "I recommend you to wear a tanktop.",
    "You should wear a warm jumper.",
]

UNION_TRIPLETS = [
    {
        "person": "Daughter Bianca",
        "profession": "receptionist",
        "place": "cozy hotel",
        "sentence": "My daughter Bianca is a receptionist in a very cozy hotel in the city.",
        "explanation": "Bianca trabaja como recepcionista en un hotel acogedor.",
    },
    {
        "person": "Cousin Jason",
        "profession": "chef",
        "place": "local restaurant",
        "sentence": "My cousin Jason is a chef in a local restaurant.",
        "explanation": "Jason trabaja como chef en un restaurante local.",
    },
    {
        "person": "Uncle Shawn",
        "profession": "police officer",
        "place": "touristic places",
        "sentence": "My uncle Shawn is a police officer around touristic places.",
        "explanation": "Shawn es oficial de policía en lugares turísticos.",
    },
]


class Command(BaseCommand):
    help = "Create the default level 1 content used by the game frontend."

    @transaction.atomic
    def handle(self, *args, **options):
        level, _ = Nivel.objects.get_or_create(
            numero=1,
            defaults={
                "titulo": "Aeropuerto Jorge Chávez",
                "descripcion": "Ayuda al turista durante su llegada al Perú.",
            },
        )

        bag_exercise = self.exercise(
            level, 1, Ejercicio.Tipo.BUSCAR_OBJETOS,
            "Encuentra la mochila azul rectangular del turista.",
            "Busca la mochila azul rectangular en la zona de equipajes.",
        )
        required_exercise_ids = {bag_exercise.pk}
        search, _ = BusquedaObjetos.objects.get_or_create(
            ejercicio=bag_exercise,
            defaults={"escena_recurso": "airport-interior"},
        )
        ObjetoBuscable.objects.update_or_create(
            busqueda=search,
            orden=1,
            defaults={
                "nombre": "Mochila azul rectangular",
                "pista": "Busca la mochila azul con una cruz.",
                "recurso_visual": "",
                "x": "0.45000",
                "y": "0.52000",
                "ancho": "0.10000",
                "alto": "0.18000",
            },
        )

        matching_exercise = self.exercise(
            level, 3, Ejercicio.Tipo.UNIR_CON_LINEAS,
            "Relaciona a cada familiar del turista con su ocupación y lugar de trabajo.",
            "Une cada familiar con su ocupación y lugar.",
        )
        required_exercise_ids.add(matching_exercise.pk)
        matching, _ = UnirConLineas.objects.get_or_create(
            ejercicio=matching_exercise,
            defaults={"mezclar_elementos": True},
        )
        for order, triplet in enumerate(UNION_TRIPLETS, start=1):
            person = self.union_element(
                matching, ElementoUnion.Categoria.PERSONAJE, triplet["person"], order,
            )
            profession = self.union_element(
                matching, ElementoUnion.Categoria.OCUPACION, triplet["profession"], order,
            )
            place = self.union_element(
                matching, ElementoUnion.Categoria.LUGAR, triplet["place"], order,
            )
            sentence, _ = EnunciadoUnion.objects.get_or_create(
                ejercicio_union=matching,
                orden=order,
                defaults={"texto": triplet["sentence"]},
            )
            SolucionEnunciadoUnion.objects.get_or_create(
                enunciado=sentence,
                defaults={
                    "personaje": person,
                    "ocupacion": profession,
                    "lugar": place,
                    "explicacion_es": triplet["explanation"],
                },
            )

        word_search_exercise = self.exercise(
            level, 2, Ejercicio.Tipo.SOPA_DE_LETRAS,
            "Encuentra las palabras relacionadas con el clima de Lima.",
            "Desliza sobre las palabras ocultas.",
        )
        soup, _ = SopaDeLetras.objects.get_or_create(
            ejercicio=word_search_exercise,
            defaults={
                "filas": len(WORD_SEARCH_GRID),
                "columnas": len(WORD_SEARCH_GRID[0]),
                "matriz": WORD_SEARCH_GRID,
            },
        )
        soup.filas = len(WORD_SEARCH_GRID)
        soup.columnas = len(WORD_SEARCH_GRID[0])
        soup.matriz = WORD_SEARCH_GRID
        soup.save(update_fields=("filas", "columnas", "matriz"))
        for order, word in enumerate(WORD_SEARCH_WORDS, start=1):
            PalabraSopaDeLetras.objects.update_or_create(
                sopa=soup,
                orden=order,
                defaults={
                    "palabra": word["word"],
                    "traduccion": word["translation"],
                    "pista": word["hint"],
                    "recurso_visual": "",
                    "fila_inicio": word["start"][0],
                    "columna_inicio": word["start"][1],
                    "fila_fin": word["end"][0],
                    "columna_fin": word["end"][1],
                },
            )
        PalabraSopaDeLetras.objects.filter(sopa=soup).exclude(
            orden__in=range(1, len(WORD_SEARCH_WORDS) + 1)
        ).delete()
        required_exercise_ids.add(word_search_exercise.pk)

        for phrase in SPEAKING_PHRASES:
            exercise = next(
                (
                    candidate
                    for candidate in level.ejercicios.filter(
                        tipo=Ejercicio.Tipo.ORAL
                    )
                    if candidate.enunciado == phrase
                    or phrase in (candidate.frases_objetivo or [])
                ),
                None,
            )
            if exercise:
                exercise.enunciado = phrase
                exercise.instruccion = "Pronuncia la frase en inglés con claridad."
                exercise.frases_objetivo = [phrase]
                exercise.idioma = "en"
                exercise.obligatorio = True
                exercise.save(update_fields=(
                    "enunciado",
                    "instruccion",
                    "frases_objetivo",
                    "idioma",
                    "obligatorio",
                ))
                required_exercise_ids.add(exercise.pk)
                continue

            order = (
                level.ejercicios.order_by("-orden")
                .values_list("orden", flat=True)
                .first()
                or 0
            ) + 1
            oral_exercise = self.exercise(
                level, order, Ejercicio.Tipo.ORAL,
                phrase,
                "Pronuncia la frase en inglés con claridad.",
                frases_objetivo=[phrase],
                idioma="en",
                obligatorio=True,
            )
            required_exercise_ids.add(oral_exercise.pk)

        Ejercicio.objects.filter(nivel=level).exclude(
            pk__in=required_exercise_ids
        ).update(obligatorio=False)
        Ejercicio.objects.filter(pk__in=required_exercise_ids).update(
            obligatorio=True
        )

        self.stdout.write(self.style.SUCCESS(
            f"Level 1 content is ready ({level.ejercicios.count()} exercises)."
        ))

    @staticmethod
    def exercise(level, order, exercise_type, prompt, instruction, **extra):
        exercise, _ = Ejercicio.objects.get_or_create(
            nivel=level,
            orden=order,
            defaults={
                "tipo": exercise_type,
                "enunciado": prompt,
                "instruccion": instruction,
                **extra,
            },
        )
        if exercise.tipo != exercise_type:
            raise CommandError(
                f"Level 1 exercise {order} already exists with type {exercise.tipo}."
            )
        if "obligatorio" in extra and exercise.obligatorio != extra["obligatorio"]:
            exercise.obligatorio = extra["obligatorio"]
            exercise.save(update_fields=("obligatorio",))
        return exercise

    @staticmethod
    def union_element(matching, category, content, order):
        element, _ = ElementoUnion.objects.get_or_create(
            ejercicio_union=matching,
            categoria=category,
            orden=order,
            defaults={"contenido": content},
        )
        return element
