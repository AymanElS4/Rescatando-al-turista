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

# PROVISIONAL: El guion del Nivel 2 no especifica cuál de los tres colores es el correcto.
# Se usa "blue" (Azul) como valor provisional configurable hasta confirmación del usuario.
PROVISIONAL_CORRECT_PASSPORT_COLOR = "blue"

PASSPORT_REGIONS = {
    "blue": {
        "nombre": "Pasaporte azul",
        "pista": "No, that's not my passport.",
        "x": "0.05000",
        "y": "0.58000",
        "ancho": "0.15000",
        "alto": "0.20000",
    },
    "yellow": {
        "nombre": "Pasaporte amarillo",
        "pista": "No, that's not my passport.",
        "x": "0.59000",
        "y": "0.35000",
        "ancho": "0.15000",
        "alto": "0.20000",
    },
    "red": {
        "nombre": "Pasaporte rojo",
        "pista": "That passport isn’t mine.",
        "x": "0.80000",
        "y": "0.74000",
        "ancho": "0.16000",
        "alto": "0.20000",
    },
}

TRAVELER_PAIRS = [
    {
        "person": "Leo",
        "country": "Brazil / Brazilian",
        "sentence": "My name is Leo and I am from Brazil (Brazilian).",
        "explanation": "I think they’re not from that country…",
    },
    {
        "person": "Emma",
        "country": "Japan / Japanese",
        "sentence": "My name is Emma and I am from Japan (Japanese).",
        "explanation": "Are you sure they come from that country?",
    },
    {
        "person": "Daniel",
        "country": "Peru / Peruvian",
        "sentence": "My name is Daniel and I am from Peru (Peruvian).",
        "explanation": "I think they’re not from that country…",
    },
    {
        "person": "Sophie",
        "country": "Germany / German",
        "sentence": "My name is Sophie and I am from Germany (German).",
        "explanation": "Are you sure they come from that country?",
    },
    {
        "person": "Mateo",
        "country": "Mexico / Mexican",
        "sentence": "My name is Mateo and I am from Mexico (Mexican).",
        "explanation": "I think they’re not from that country…",
    },
]

LEVEL_TWO_WORD_SEARCH_GRID = [
    list("BIRDWATCHING"),
    list("KLMNPQVWXYZJ"),
    list("FOOTBALLERAS"),
    list("CUVWQXZTYUIP"),
    list("AREADINGOLKO"),
    list("HJKLZXCVBNMR"),
    list("WPDANCINGQWT"),
    list("TYUIOPASDFGS"),
    list("ZXCPHOTOSVBN"),
    list("QWERASDFZXCV"),
    list("MUSICLNATURE"),
    list("PLOKMIJNUHBY"),
]

LEVEL_TWO_WORD_SEARCH_WORDS = [
    {
        "word": "BIRDWATCHING",
        "translation": "Observación de aves",
        "hint": "Pasatiempo favorito del turista.",
        "start": (0, 0),
        "end": (0, 11),
    },
    {
        "word": "FOOTBALL",
        "translation": "Fútbol",
        "hint": "Deporte que le gusta jugar a Leo.",
        "start": (2, 0),
        "end": (2, 7),
    },
    {
        "word": "READING",
        "translation": "Leer",
        "hint": "Pasatiempo que disfrutan Emma y Mateo.",
        "start": (4, 1),
        "end": (4, 7),
    },
    {
        "word": "DANCING",
        "translation": "Bailar",
        "hint": "Actividad que ama hacer Sophie.",
        "start": (6, 2),
        "end": (6, 8),
    },
    {
        "word": "PHOTOS",
        "translation": "Fotos",
        "hint": "Emma, Daniel y Mateo disfrutan tomarlas.",
        "start": (8, 3),
        "end": (8, 8),
    },
    {
        "word": "MUSIC",
        "translation": "Música",
        "hint": "Leo y Sophie disfrutan escucharla.",
        "start": (10, 0),
        "end": (10, 4),
    },
    {
        "word": "NATURE",
        "translation": "Naturaleza",
        "hint": "Emma y Daniel aman los paisajes y la naturaleza.",
        "start": (10, 6),
        "end": (10, 11),
    },
    {
        "word": "SPORTS",
        "translation": "Deportes",
        "hint": "A Daniel le gusta practicarlos.",
        "start": (2, 11),
        "end": (7, 11),
    },
]

LEVEL_TWO_SPEAKING_TURNS = [
    {
        "order": 4,
        "traveler": "Leo",
        "preference": "I’d like to see farm animals, like cows or horses",
        "target": "I recommend visiting the local farmhouse",
    },
    {
        "order": 5,
        "traveler": "Emma",
        "preference": "I’d like to see the fruits and flowers of Peru",
        "target": "I recommend stopping by the market.",
    },
    {
        "order": 6,
        "traveler": "Daniel",
        "preference": "I’d like to play soccer or basketball",
        "target": "I’d recommend visiting the local park.",
    },
    {
        "order": 7,
        "traveler": "Sophie",
        "preference": "I want to dance and listen to the cultural music in Peru.",
        "target": "I’d recommend going to the local town square",
    },
    {
        "order": 8,
        "traveler": "Mateo",
        "preference": "I’d like to take photos of beautiful landscapes!",
        "target": "I’d recommend going to the viewpoint.",
    },
]


class Command(BaseCommand):
    help = "Create or update idempotent Level 2 content (Hotel check-in, travelers, hobbies, itinerary)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--passport-color",
            default=PROVISIONAL_CORRECT_PASSPORT_COLOR,
            choices=("blue", "yellow", "red"),
            help="Color correcto del pasaporte (provisional: blue).",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        correct_color = options["passport_color"]

        level, _ = Nivel.objects.update_or_create(
            numero=2,
            defaults={
                "titulo": "Hotel Familiar",
                "descripcion": (
                    "Haz check-in en el hotel familiar, conoce a cinco viajeros, "
                    "descubre sus pasatiempos y organiza su itinerario."
                ),
            },
        )

        # Actividad 1: Búsqueda del pasaporte en recepción (orden 1, BUSCAR_OBJETOS)
        passport_exercise = self._upsert_exercise(
            level=level,
            order=1,
            exercise_type=Ejercicio.Tipo.BUSCAR_OBJETOS,
            prompt=f"Find the tourist's {correct_color} passport around the hotel reception.",
            instruction="Busca por el mapa y selecciona el pasaporte que menciona el turista.",
            idioma="en",
            obligatorio=True,
            contenido={"actividad": "recepcion_pasaporte"},
        )
        passport_exercise.opciones.all().delete()
        passport_search, _ = BusquedaObjetos.objects.update_or_create(
            ejercicio=passport_exercise,
            defaults={"escena_recurso": "hotel-reception-map"},
        )
        passport_region = PASSPORT_REGIONS[correct_color]
        ObjetoBuscable.objects.update_or_create(
            busqueda=passport_search,
            orden=1,
            defaults={
                "nombre": "Pasaporte del turista",
                "pista": "Busca el pasaporte por toda la recepción del hotel.",
                "recurso_visual": "",
                "x": passport_region["x"],
                "y": passport_region["y"],
                "ancho": passport_region["ancho"],
                "alto": passport_region["alto"],
            },
        )
        ObjetoBuscable.objects.filter(busqueda=passport_search).exclude(orden=1).delete()

        # Actividad 2: Conocer a los cinco viajeros - Unir con líneas (orden 2)
        matching_exercise = self._upsert_exercise(
            level=level,
            order=2,
            exercise_type=Ejercicio.Tipo.UNIR_CON_LINEAS,
            prompt="Match each traveler with their country and nationality.",
            instruction="Une a cada viajero con su país y nacionalidad.",
            idioma="en",
            obligatorio=True,
            contenido={"actividad": "viajeros_paises"},
        )
        matching, _ = UnirConLineas.objects.update_or_create(
            ejercicio=matching_exercise,
            defaults={"mezclar_elementos": True},
        )
        for order, pair in enumerate(TRAVELER_PAIRS, start=1):
            person, _ = ElementoUnion.objects.update_or_create(
                ejercicio_union=matching,
                categoria=ElementoUnion.Categoria.PERSONAJE,
                orden=order,
                defaults={"contenido": pair["person"]},
            )
            country, _ = ElementoUnion.objects.update_or_create(
                ejercicio_union=matching,
                categoria=ElementoUnion.Categoria.PAIS,
                orden=order,
                defaults={"contenido": pair["country"]},
            )
            sentence, _ = EnunciadoUnion.objects.update_or_create(
                ejercicio_union=matching,
                orden=order,
                defaults={"texto": pair["sentence"]},
            )
            SolucionEnunciadoUnion.objects.update_or_create(
                enunciado=sentence,
                defaults={
                    "personaje": person,
                    "ocupacion": None,
                    "lugar": None,
                    "pais": country,
                    "explicacion_es": pair["explanation"],
                },
            )
        EnunciadoUnion.objects.filter(ejercicio_union=matching).exclude(
            orden__in=range(1, len(TRAVELER_PAIRS) + 1)
        ).delete()
        ElementoUnion.objects.filter(ejercicio_union=matching).exclude(
            orden__in=range(1, len(TRAVELER_PAIRS) + 1)
        ).delete()

        # Actividad 3: Pasatiempos - Sopa de letras (orden 3)
        word_search_exercise = self._upsert_exercise(
            level=level,
            order=3,
            exercise_type=Ejercicio.Tipo.SOPA_DE_LETRAS,
            prompt="Find the hobbies and interests mentioned by the travelers.",
            instruction="Encuentra en la sopa de letras los pasatiempos de los viajeros.",
            idioma="en",
            obligatorio=True,
            contenido={"actividad": "pasatiempos_sopa"},
        )
        soup, _ = SopaDeLetras.objects.update_or_create(
            ejercicio=word_search_exercise,
            defaults={
                "filas": len(LEVEL_TWO_WORD_SEARCH_GRID),
                "columnas": len(LEVEL_TWO_WORD_SEARCH_GRID[0]),
                "matriz": LEVEL_TWO_WORD_SEARCH_GRID,
            },
        )
        for order, word in enumerate(LEVEL_TWO_WORD_SEARCH_WORDS, start=1):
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
            orden__in=range(1, len(LEVEL_TWO_WORD_SEARCH_WORDS) + 1)
        ).delete()

        # Actividad 4: Speaking - Recomendar el itinerario (órdenes 4..8)
        required_orders = {1, 2, 3}
        for turn in LEVEL_TWO_SPEAKING_TURNS:
            required_orders.add(turn["order"])
            self._upsert_exercise(
                level=level,
                order=turn["order"],
                exercise_type=Ejercicio.Tipo.ORAL,
                prompt=turn["target"],
                instruction=f"Responde como guía a {turn['traveler']}: {turn['preference']}",
                idioma="en",
                obligatorio=True,
                frases_objetivo=[turn["target"]],
                contenido={
                    "actividad": "itinerario_speaking",
                    "viajero": turn["traveler"],
                    "preferencia": turn["preference"],
                },
            )

        Ejercicio.objects.filter(nivel=level).exclude(
            orden__in=required_orders
        ).update(obligatorio=False)

        self.stdout.write(
            self.style.SUCCESS(
                f"Level 2 content is ready ({level.ejercicios.count()} exercises, "
                f"provisional passport color: {correct_color})."
            )
        )

    @staticmethod
    def _upsert_exercise(
        level,
        order,
        exercise_type,
        prompt,
        instruction,
        **extra,
    ):
        existing = Ejercicio.objects.filter(nivel=level, orden=order).first()
        if existing and existing.tipo != exercise_type:
            if existing.intentos.exists():
                raise CommandError(
                    f"Level 2 exercise {order} already exists with type {existing.tipo} and has attempts."
                )
        exercise, _ = Ejercicio.objects.update_or_create(
            nivel=level,
            orden=order,
            defaults={
                "tipo": exercise_type,
                "enunciado": prompt,
                "instruccion": instruction,
                **extra,
            },
        )
        return exercise
