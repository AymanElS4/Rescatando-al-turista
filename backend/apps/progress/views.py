from django.db.models import Exists, OuterRef, Q
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.content.models import Nivel

from .models import Intento, ProgresoNivel, RegistroNivel, ReinicioProgreso
from .serializers import (
    IntentoCreateSerializer,
    IntentoSerializer,
    ProgresoNivelSerializer,
    RegistroNivelSerializer,
    ReinicioProgresoSerializer,
)
from .services import ProgressService


class MyProgressListView(generics.ListAPIView):
    serializer_class = ProgresoNivelSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return ProgresoNivel.objects.filter(jugador=self.request.user).select_related("nivel")


class MyAttemptListView(generics.ListAPIView):
    serializer_class = IntentoSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return Intento.objects.filter(jugador=self.request.user).select_related(
            "ejercicio"
        ).order_by("-fecha_hora", "-intento_id")


class MyLevelRecordsView(generics.ListAPIView):
    serializer_class = RegistroNivelSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        # Solo devuelve registros de niveles actualmente completados, no invalidados por un reinicio
        # y sin niveles previos pendientes por completar.
        active_progress = ProgresoNivel.objects.filter(
            jugador=self.request.user,
            nivel=OuterRef("nivel"),
            estado=ProgresoNivel.Estado.COMPLETADO,
        ).filter(
            Q(fecha_reinicio__isnull=True)
            | Q(fecha_reinicio__lt=OuterRef("fecha_finalizacion"))
        )
        completed_previous_progress = ProgresoNivel.objects.filter(
            jugador=self.request.user,
            nivel=OuterRef("pk"),
            estado=ProgresoNivel.Estado.COMPLETADO,
        )
        incomplete_previous = Nivel.objects.filter(
            numero__lt=OuterRef("nivel__numero"),
        ).filter(~Exists(completed_previous_progress))
        return (
            RegistroNivel.objects.filter(jugador=self.request.user)
            .filter(Exists(active_progress))
            .filter(~Exists(incomplete_previous))
            .select_related("nivel")
            .order_by("-fecha_finalizacion", "-registro_id")
        )


class MyProgressResetHistoryView(generics.ListAPIView):
    serializer_class = ReinicioProgresoSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return ReinicioProgreso.objects.filter(
            jugador=self.request.user
        ).select_related("nivel")


class StartLevelView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, nivel_id):
        try:
            level = Nivel.objects.get(nivel_id=nivel_id)
        except Nivel.DoesNotExist:
            return Response({"detail": "Nivel no encontrado."},
                            status=status.HTTP_404_NOT_FOUND)
        progress = ProgressService.start_level(request.user, level)
        return Response(ProgresoNivelSerializer(progress).data)


class ResetLevelView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, nivel_id):
        try:
            level = Nivel.objects.get(nivel_id=nivel_id)
        except Nivel.DoesNotExist:
            return Response({"detail": "Nivel no encontrado."},
                            status=status.HTTP_404_NOT_FOUND)
        reset_record, progress = ProgressService.reset_level(request.user,
                                                             level)
        return Response(
            {
                "reinicio": ReinicioProgresoSerializer(reset_record).data,
                "progreso": ProgresoNivelSerializer(progress).data,
            },
            status=status.HTTP_201_CREATED,
        )


class SubmitAttemptView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        serializer = IntentoCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        attempt, created = ProgressService.submit_attempt(request.user,
                                                          serializer.validated_data)
        data = IntentoSerializer(attempt).data
        data["created"] = created
        data["soles_ganados"] = getattr(attempt, "soles_ganados", 0)
        return Response(data,
                        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class FinalizeLevelView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, nivel_id):
        try:
            level = Nivel.objects.get(nivel_id=nivel_id)
        except Nivel.DoesNotExist:
            return Response({"detail": "Nivel no encontrado."},
                            status=status.HTTP_404_NOT_FOUND)
        progress = ProgresoNivel.objects.filter(
            jugador=request.user,
            nivel=level,
        ).only("estado").first()
        already_completed = bool(
            progress and progress.estado == ProgresoNivel.Estado.COMPLETADO
        )
        record = ProgressService.finalize_level(request.user, level)
        return Response(RegistroNivelSerializer(record).data,
                        status=status.HTTP_200_OK if already_completed else status.HTTP_201_CREATED)