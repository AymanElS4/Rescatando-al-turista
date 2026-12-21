from django.core.management import BaseCommand, CommandError, call_command


class Command(BaseCommand):
    help = "Carga el contenido del Nivel 6 desde content_data/level_6.json (atajo de import_level_content)."

    def handle(self, *args, **options):
        try:
            call_command("import_level_content", level=6, stdout=self.stdout)
        except CommandError:
            raise
