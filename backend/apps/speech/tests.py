from pathlib import Path
from decimal import Decimal
from unittest.mock import patch

from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import SimpleTestCase, TestCase, override_settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework.test import APIClient

from apps.content.models import Ejercicio, Nivel
from apps.avatars.models import Avatar
from apps.progress.models import Intento, IntentoOral, ResultadoVerificacionOral
from apps.speech.services.voice_services import (
    SpeechModelUnavailable,
    VoiceService,
    VoskSpeechRecognitionBackend,
)


class VoiceServiceTests(SimpleTestCase):
    @override_settings(SPEECH_RECOGNITION_BACKEND="vosk")
    def test_selects_configured_vosk_backend(self):
        service = VoiceService()

        self.assertIsInstance(service.backend, VoskSpeechRecognitionBackend)

    @override_settings(SPEECH_RECOGNITION_BACKEND="unknown")
    def test_unavailable_backend_is_reported(self):
        with self.assertRaises(SpeechModelUnavailable):
            VoiceService()


class SpeechAPITests(TestCase):
    expected_transcription = "hello good morning how are you"

    def setUp(self):
        password = "secure-password-123"
        user = get_user_model().objects.create_user(
            email="speech@example.com",
            password=password,
            nombre="Jugador",
        )
        self.client = APIClient()
        login_response = self.client.post(
            reverse("token_obtain_pair"),
            {"email": user.email, "password": password},
            format="json",
        )
        self.assertEqual(login_response.status_code, 200)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login_response.data['access']}"
        )
        self.audio_path = Path(settings.BASE_DIR) / "record_out.wav"

    def audio_upload(self):
        return SimpleUploadedFile(
            self.audio_path.name,
            self.audio_path.read_bytes(),
            content_type="audio/wav",
        )

    @patch(
        "apps.speech.views.VoiceService.transcribe_wav",
        return_value={
            "text": "The passport is inside the suitcase. Please check the map.",
            "confidence": 0.9,
        },
    )
    def test_evaluation_uses_target_phrases_instead_of_exercise_prompt(
        self,
        transcribe_wav,
    ):
        level = Nivel.objects.create(numero=1, titulo="Nivel oral")
        target_phrases = [
            "The passport is inside the suitcase.",
            "Please check the map.",
        ]
        exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.ORAL,
            orden=1,
            enunciado="Repite las oraciones que escuchas.",
            frases_objetivo=target_phrases,
        )

        response = self.client.post(
            reverse("evaluate-speech"),
            {
                "ejercicio": str(exercise.ejercicio_id),
                "audio": SimpleUploadedFile(
                    "respuesta.wav",
                    b"mock audio",
                    content_type="audio/wav",
                ),
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["frases_objetivo"], target_phrases)
        self.assertEqual(
            response.data["frase_objetivo"],
            " ".join(target_phrases),
        )
        self.assertEqual(response.data["puntuacion_coincidencia"], 100)
        transcribe_wav.assert_called_once()

    def test_level_requires_successful_lima_and_cusco_speaking_attempts(self):
        level = Nivel.objects.create(numero=1, titulo="Lima y Cusco")
        exercises = [
            Ejercicio.objects.create(
                nivel=level,
                tipo=Ejercicio.Tipo.ORAL,
                orden=order,
                enunciado=phrase,
                frases_objetivo=[phrase],
                obligatorio=True,
                idioma="en",
            )
            for order, phrase in enumerate(
                (
                    "I recommend you to wear a tanktop.",
                    "You should wear a warm jumper.",
                ),
                start=1,
            )
        ]

        with (
            patch(
                "apps.speech.views.VoiceService.transcribe_wav",
                return_value={"text": "You should wear a warm jumper.", "confidence": 0.9},
            ),
            patch(
                "apps.speech.views.SpeechEvaluator.evaluate",
                return_value={"score": Decimal("50.00")},
            ),
        ):
            first_response = self.client.post(
                reverse("evaluate-speech"),
                {
                    "ejercicio": str(exercises[0].ejercicio_id),
                    "audio": SimpleUploadedFile(
                        "lima.wav",
                        b"audio",
                        content_type="audio/wav",
                    ),
                },
                format="multipart",
            )
            self.assertEqual(first_response.status_code, 201, first_response.data)
            self.assertTrue(first_response.data["completado"])

            finalize_before_cusco = self.client.post(
                reverse("finalize-level", kwargs={"nivel_id": level.nivel_id}),
                format="json",
            )
            self.assertEqual(finalize_before_cusco.status_code, 400)

            second_response = self.client.post(
                reverse("evaluate-speech"),
                {
                    "ejercicio": str(exercises[1].ejercicio_id),
                    "audio": SimpleUploadedFile(
                        "cusco.wav",
                        b"audio",
                        content_type="audio/wav",
                    ),
                },
                format="multipart",
            )

        self.assertEqual(second_response.status_code, 201, second_response.data)
        self.assertTrue(second_response.data["completado"])

        finalize_after_cusco = self.client.post(
            reverse("finalize-level", kwargs={"nivel_id": level.nivel_id}),
            format="json",
        )
        self.assertEqual(finalize_after_cusco.status_code, 201, finalize_after_cusco.data)

    def test_real_recording_is_transcribed_and_saved_as_oral_attempt(self):
        with self.assertLogs(
            "apps.speech.services.voice_services",
            level="INFO",
        ) as speech_logs:
            recognition_response = self.client.post(
                reverse("recognize-audio"),
                {"audio": self.audio_upload()},
                format="multipart",
            )

        self.assertEqual(recognition_response.status_code, 200)
        self.assertTrue(any(
            f"Vosk transcription: {self.expected_transcription}" in message
            for message in speech_logs.output
        ))
        self.assertEqual(
            recognition_response.data["transcripcion"],
            self.expected_transcription,
        )
        self.assertGreater(recognition_response.data["confianza_reconocimiento"], 0)
        self.assertLessEqual(recognition_response.data["confianza_reconocimiento"], 1)

        level = Nivel.objects.create(numero=1, titulo="Nivel oral")
        exercise = Ejercicio.objects.create(
            nivel=level,
            tipo=Ejercicio.Tipo.ORAL,
            orden=1,
            enunciado=self.expected_transcription,
        )
        evaluation_response = self.client.post(
            reverse("evaluate-speech"),
            {
                "ejercicio": str(exercise.ejercicio_id),
                "audio": self.audio_upload(),
            },
            format="multipart",
        )

        self.assertEqual(evaluation_response.status_code, 201)
        self.assertEqual(
            evaluation_response.data["transcripcion"],
            self.expected_transcription,
        )
        self.assertEqual(evaluation_response.data["puntuacion_coincidencia"], 100)
        self.assertEqual(evaluation_response.data["soles_ganados"], 10)
        self.assertEqual(Avatar.objects.get(jugador__email="speech@example.com").soles, 10)

        attempt = Intento.objects.get(
            intento_id=evaluation_response.data["intento_id"]
        )
        oral_attempt = IntentoOral.objects.get(intento=attempt)
        result = ResultadoVerificacionOral.objects.get(intento=oral_attempt)
        self.assertEqual(oral_attempt.transcripcion, self.expected_transcription)
        self.assertTrue(oral_attempt.aceptado)
        self.assertEqual(result.puntuacion, 100)
