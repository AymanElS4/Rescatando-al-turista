import io
import json
import logging
import time
import wave
from abc import ABC, abstractmethod
from functools import lru_cache
from pathlib import Path

from django.conf import settings


logger = logging.getLogger(__name__)


class SpeechModelUnavailable(Exception):
    pass


class InvalidAudio(Exception):
    pass



@lru_cache(maxsize=1)
def _load_vosk_model(model_path: str):
    try:
        from vosk import Model, SetLogLevel
    except ImportError as exc:
        raise SpeechModelUnavailable(
            "La dependencia Vosk no está instalada."
        ) from exc

    path = Path(model_path)

    if not path.exists() or not path.is_dir():
        raise SpeechModelUnavailable(
            "No se encontró un modelo Vosk válido."
        )

    SetLogLevel(-1)
    return Model(str(path))


class SpeechRecognitionBackend(ABC):
    @abstractmethod
    def transcribe_wav(self, uploaded_file):
        raise NotImplementedError


class VoskSpeechRecognitionBackend(SpeechRecognitionBackend):
    def transcribe_wav(self, uploaded_file):
        try:
            from vosk import KaldiRecognizer
        except ImportError as exc:
            raise SpeechModelUnavailable(
                "La dependencia Vosk no está instalada."
            ) from exc

        model_path = settings.VOSK_MODEL_PATH

        if not model_path:
            raise SpeechModelUnavailable(
                "No se ha configurado VOSK_MODEL_PATH."
            )

        model_load_started = time.perf_counter()
        logger.info("Loading configured Vosk speech model.")
        model = _load_vosk_model(str(model_path))
        logger.info(
            "Vosk speech model ready in %.2f seconds.",
            time.perf_counter() - model_load_started,
        )

        uploaded_file.seek(0)

        transcription_started = time.perf_counter()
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

        recognized_text = " ".join(transcriptions).strip()
        logger.info(
            "Vosk audio transcription completed in %.2f seconds.",
            time.perf_counter() - transcription_started,
        )
        logger.info("Vosk transcription: %s", recognized_text or "<empty>")
        return {
            "text": recognized_text,
            "confidence": average_confidence
        }


class VoiceService:
    backends = {
        "vosk": VoskSpeechRecognitionBackend,
    }

    def __init__(self, backend_name=None):
        backend_name = (
            backend_name or settings.SPEECH_RECOGNITION_BACKEND
        ).strip().lower()
        backend_class = self.backends.get(backend_name)
        if backend_class is None:
            raise SpeechModelUnavailable(
                f"El motor de reconocimiento '{backend_name}' no está disponible."
            )
        self.backend = backend_class()

    def transcribe_wav(self, uploaded_file):
        return self.backend.transcribe_wav(uploaded_file)
