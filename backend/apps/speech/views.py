from pathlib import Path

from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import AudioEvaluationInputSerializer
from .services.speech_evaluator import SpeechEvaluator
from .services.voice_services import InvalidAudio, SpeechModelUnavailable, VoiceService

from apps.progress.models import (
    Intento,
)
from apps.progress.serializers import RetroalimentacionSerializer
from apps.progress.services import ProgressService


class ReconocerAudioView(APIView):
    permission_classes = (IsAuthenticated,)
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request):
        audio = request.FILES.get("audio")

        if not audio:
            return Response(
                {"error": "Debes enviar un archivo de audio."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if audio.size > 10 * 1024 * 1024:
            return Response(
                {"error": "El archivo supera los 10 MB permitidos."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if Path(audio.name).suffix.lower() != ".wav":
            return Response(
                {"error": "Por ahora solamente se aceptan archivos WAV."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            result = VoiceService().transcribe_wav(audio)
        except InvalidAudio as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except SpeechModelUnavailable as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response({
            "transcripcion": result["text"],
            "confianza_reconocimiento": result["confidence"],
        })


class EvaluateSpeechView(APIView):
    permission_classes = (IsAuthenticated,)
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request):
        serializer = AudioEvaluationInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        exercise = serializer.validated_data["ejercicio_obj"]
        audio = serializer.validated_data["audio"]
        # Verifica que el jugador tenga permiso de iniciar este nivel.
        ProgressService.start_level(request.user, exercise.nivel)
        try:
            transcription = VoiceService().transcribe_wav(audio)
        except SpeechModelUnavailable as exc:
            return Response({"detail": str(exc)},
                            status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except InvalidAudio as exc:
            return Response({"audio": str(exc)},
                            status=status.HTTP_400_BAD_REQUEST)

        evaluation = SpeechEvaluator().evaluate(exercise.enunciado,
                                                transcription["text"])
        intento_id = serializer.validated_data.get("intento_id")
        if intento_id:
            existing = Intento.objects.filter(intento_id=intento_id).first()
            if existing:
                if existing.jugador_id != request.user.pk:
                    return Response({"detail": "El identificador de intento pertenece a otro usuario."}, status=status.HTTP_400_BAD_REQUEST)
                if existing.ejercicio_id != exercise.pk:
                    return Response({"detail": "El identificador ya fue utilizado para otro ejercicio."}, status=status.HTTP_400_BAD_REQUEST)
                oral = getattr(existing, "oral", None)
                resultado = getattr(oral, "resultado_verificacion", None) if oral else None
                return Response({
                    "intento_id": existing.intento_id,
                    "resultado_id": resultado.resultado_id if resultado else None,
                    "frase_objetivo": exercise.enunciado,
                    "transcripcion": oral.transcripcion if oral else "",
                    "puntuacion_coincidencia": resultado.puntuacion if resultado else existing.puntuacion,
                    "evaluacion_fonetica": False,
                    "creado": False,
                    "completado": existing.completado,
                    "es_correcto": existing.es_correcto,
                    "soles_ganados": 0,
                    "retroalimentaciones": RetroalimentacionSerializer(
                        existing.retroalimentaciones.all(),
                        many=True,
                    ).data,
                }, status=status.HTTP_200_OK)
        attempt, created = ProgressService.submit_oral_attempt(
            request.user,
            exercise,
            evaluation,
            transcription["text"],
            audio.name,
            attempt_id=intento_id,
        )
        resultado = attempt.oral.resultado_verificacion
        return Response({
            "intento_id": attempt.intento_id,
            "resultado_id": resultado.resultado_id,
            "frase_objetivo": exercise.enunciado,
            "transcripcion": transcription["text"],
            "puntuacion_coincidencia": evaluation["score"],
            "confianza_media": transcription["confidence"],
            "nota": "La puntuación mide coincidencia textual de la transcripción; no es una medición fonética.",
            "creado": created,
            "completado": attempt.completado,
            "es_correcto": attempt.es_correcto,
            "soles_ganados": getattr(attempt, "soles_ganados", 0),
            "retroalimentaciones": RetroalimentacionSerializer(
                attempt.retroalimentaciones.all(),
                many=True,
            ).data,
        }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)