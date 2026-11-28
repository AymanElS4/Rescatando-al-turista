from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework.test import APIClient

from apps.content.models import Ejercicio, Nivel
from apps.avatars.models import Avatar
from apps.progress.models import Intento, IntentoOral, ResultadoVerificacionOral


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

    def test_real_recording_is_transcribed_and_saved_as_oral_attempt(self):
        recognition_response = self.client.post(
            reverse("recognize-audio"),
            {"audio": self.audio_upload()},
            format="multipart",
        )

        self.assertEqual(recognition_response.status_code, 200)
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
