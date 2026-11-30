import os
import django

# Inicializar Django antes de importar VoiceService
os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "config.settings"
)

django.setup()
from backend.apps.speech.services.voice_services import VoiceService

# Probar el audio
with open("record_out.wav", "rb") as archivo:
    resultado = VoiceService().transcribe_wav(archivo)

print("Resultado:", resultado)