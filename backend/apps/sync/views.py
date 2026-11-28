from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import generics, status
from apps.content.models import Nivel
from .serializers import (
    SyncBatchInputSerializer,
    OfflinePackageSerializer,
    OfflineValidationPackageSerializer,
)
from .models import LoteSincronizacion
from .services import SyncService


class SyncAttemptsView(APIView):
    permission_classes = (IsAuthenticated,)
    def post(self, request):
        serializer = SyncBatchInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        batch, created = SyncService.sync_attempts(
            request.user,
            serializer.validated_data["clave_idempotencia"],
            serializer.validated_data["intentos"],
        )
        return Response({
            "lote_id": batch.lote_id,
            "cantidad_recibida": batch.cantidad_recibida,
            "cantidad_procesada": batch.cantidad_procesada,
            "resultado": batch.resultado,
            "nuevo": created,
        }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

class OfflineLevelPackageView(APIView):
    permission_classes = (IsAuthenticated,)
    def get(self, request, nivel_id):
        level = SyncService.offline_package(nivel_id)
        return Response(OfflinePackageSerializer(level).data)

class OfflineLevelValidationView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, nivel_id):
        level = SyncService.offline_package(nivel_id)
        return Response(OfflineValidationPackageSerializer(level).data)

class SyncHistoryView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    def get_queryset(self):
        return LoteSincronizacion.objects.filter(jugador=self.request.user)
    def list(self, request, *args, **kwargs):
        qs = self.get_queryset()
        return Response([{
            "lote_id": x.lote_id,
            "clave_idempotencia": x.clave_idempotencia,
            "cantidad_recibida": x.cantidad_recibida,
            "cantidad_procesada": x.cantidad_procesada,
            "recibido_en": x.recibido_en,
        } for x in qs])
