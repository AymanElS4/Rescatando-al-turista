from django.core.management import BaseCommand, CommandError, call_command


class Command(BaseCommand):
    help = "Carga el contenido del Nivel 5 desde content_data/level_5.json (atajo de import_level_content)."

    def handle(self, *args, **options):
        try:
            call_command("import_level_content", level=5, stdout=self.stdout)
        except CommandError:
            raise
