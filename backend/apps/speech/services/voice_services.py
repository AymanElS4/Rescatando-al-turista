import io
import json
import wave
from functools import lru_cache
from pathlib import Path
from django.conf import settings
from vosk import KaldiRecognizer, SetLogLevel

model_path = settings.VOSK_MODEL_PATH

SetLogLevel(-1)


class SpeechModelUnavailable(Exception):
    pass


class InvalidAudio(Exception):
    pass



@lru_cache(maxsize=1)
def _load_vosk_model(model_path: str):
    try:
        from vosk import Model
    except ImportError as exc:
        raise SpeechModelUnavailable(
            "La dependencia Vosk no está instalada."
        ) from exc

    path = Path(model_path)

    if not path.exists() or not path.is_dir():
        raise SpeechModelUnavailable(
            "No se encontró un modelo Vosk válido."
        )

    return Model(str(path))


class VoiceService:

    def transcribe_wav(self, uploaded_file):

        model_path = settings.VOSK_MODEL_PATH

        if not model_path:
            raise SpeechModelUnavailable(
                "No se ha configurado VOSK_MODEL_PATH."
            )

        model = _load_vosk_model(str(model_path))

        uploaded_file.seek(0)

        try:
            with wave.open(
                io.BytesIO(uploaded_file.read()), "rb"
            ) as wav_file:

                if (
                    wav_file.getnchannels() != 1
                    or wav_file.getsampwidth() != 2
                    or wav_file.getcomptype() != "NONE"
                ):
                    raise InvalidAudio(
                        "El audio debe ser WAV PCM mono de 16 bits."
                    )

                recognizer = KaldiRecognizer(
                    model,
                    wav_file.getframerate()
                )

                recognizer.SetWords(True)

                transcriptions = []
                confidences = []

                while True:
                    chunk = wav_file.readframes(4000)

                    if not chunk:
                        break

                    if recognizer.AcceptWaveform(chunk):
                        result = json.loads(recognizer.Result())

                        if result.get("text"):
                            transcriptions.append(result["text"])

                        confidences.extend(
                            word["conf"]
                            for word in result.get("result", [])
                            if "conf" in word
                        )

                final_result = json.loads(
                    recognizer.FinalResult()
                )

                if final_result.get("text"):
                    transcriptions.append(final_result["text"])

                confidences.extend(
                    word["conf"]
                    for word in final_result.get("result", [])
                    if "conf" in word
                )

        except wave.Error as exc:
            raise InvalidAudio(
                "El archivo no es un WAV válido."
            ) from exc

        average_confidence = (
            sum(confidences) / len(confidences)
            if confidences else None
        )

        return {
            "text": " ".join(transcriptions).strip(),
            "confidence": average_confidence
        }