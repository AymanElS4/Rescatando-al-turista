from django.core.management import BaseCommand, CommandError

from apps.content.level_importer import (
    LevelContentError,
    default_path,
    import_level,
    load_document,
    validate_document,
)


class Command(BaseCommand):
    help = (
        "Importa (crea o actualiza, de forma idempotente) los ejercicios de un nivel desde un "
        "documento JSON. Ej.: manage.py import_level_content --level 3  |  --file ruta/level_3.json"
    )

    def add_arguments(self, parser):
        parser.add_argument("--level", type=int, help="Número de nivel (usa content_data/level_<n>.json).")
        parser.add_argument("--file", action="append", default=[], help="Ruta de un documento JSON (repetible).")
        parser.add_argument("--dry-run", action="store_true", help="Solo valida el documento; no escribe en la base de datos.")

    def handle(self, *args, **options):
        paths = [*options["file"]]
        if options["level"]:
            paths.append(default_path(options["level"]))
        if not paths:
            raise CommandError("Indique --level <n> o --file <ruta>.")
        for path in paths:
            try:
                data = load_document(path)
                if options["dry_run"]:
                    validate_document(data)
                result = import_level(data, dry_run=options["dry_run"])
            except LevelContentError as exc:
                raise CommandError(str(exc)) from exc
            verb = "Documento válido" if options["dry_run"] else "Nivel importado"
            self.stdout.write(self.style.SUCCESS(
                f"{verb}: nivel {result['nivel']} ({result['ejercicios']} ejercicios) desde {path}"
            ))
