import os
import django

# Inicializar Django antes de importar VoskService
os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "config.settings"
)

django.setup()
from backend.apps.speech.services.voice_services import VoskService

# Probar el audio
with open("record_out.wav", "rb") as archivo:
    resultado = VoskService().transcribe_wav(archivo)

print("Resultado:", resultado)