import io
import json
import wave
from functools import lru_cache
from pathlib import Path
from django.conf import settings
from vosk import Model, KaldiRecognizer, SetLogLevel


SetLogLevel(-1)


def transcribir_audio(ruta_audio):


class SpeechModelUnavailable(Exception):
    pass


class InvalidAudio(Exception):
    pass

@lru_cache(maxsize=1)
def cargar_modelo():
    model_path = Path(settings.VOSK_MODEL_PATH)
    if not model_path.is_dir():
        raise FileNotFoundError(
            f"No se encontró el modelo Vosk: {model_path}"
        )

    return Model(str(model_path))


class VoskService:
    def transcribe_wav(ruta_audio):
       with wave.open(str(ruta_audio), "rb") as audio:
       
               # Comprobar formato compatible
               if (
                   audio.getnchannels() != 1
                   or audio.getsampwidth() != 2
                   or audio.getcomptype() != "NONE"
               ):
                   raise ValueError(
                       "El audio debe ser WAV, mono y PCM de 16 bits."
                   )
       
               recognizer = KaldiRecognizer(
                   cargar_modelo(),
                   audio.getframerate()
               )
       
               recognizer.SetWords(True)
       
               fragmentos = []
       
               while True:
                   datos = audio.readframes(4000)
       
                   if not datos:
                       break
       
                   if recognizer.AcceptWaveform(datos):
                       resultado = json.loads(recognizer.Result())
       
                       texto = resultado.get("text", "")
       
                       if texto:
                           fragmentos.append(texto)
       
               resultado_final = json.loads(recognizer.FinalResult())
       
               texto_final = resultado_final.get("text", "")
       
               if texto_final:
                   fragmentos.append(texto_final)
       
               return " ".join(fragmentos).strip()