from django.core.management import BaseCommand, CommandError, call_command


class Command(BaseCommand):
    help = "Carga el contenido del Nivel 4 desde content_data/level_4.json (atajo de import_level_content)."

    def handle(self, *args, **options):
        try:
            call_command("import_level_content", level=4, stdout=self.stdout)
        except CommandError:
            raise
