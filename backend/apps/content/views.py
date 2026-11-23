from rest_framework import generics
from rest_framework.permissions import SAFE_METHODS, IsAdminUser, IsAuthenticated

from .models import Ejercicio, Nivel
from .serializers import (
    EjercicioCreateSerializer,
    EjercicioSerializer,
    EjercicioUpdateSerializer,
    NivelDetailSerializer,
    NivelSerializer,
)


class StaffWriteAuthenticatedReadMixin:
    def get_permissions(self):
        permission_class = (
            IsAuthenticated if self.request.method in SAFE_METHODS else IsAdminUser
        )
        return [permission_class()]


class NivelListView(StaffWriteAuthenticatedReadMixin, generics.ListCreateAPIView):
    serializer_class = NivelSerializer

    def get_queryset(self):
        return Nivel.objects.all().prefetch_related("ejercicios__opciones", "ejercicios__audios")


class NivelDetailView(StaffWriteAuthenticatedReadMixin, generics.RetrieveUpdateAPIView):
    serializer_class = NivelDetailSerializer
    queryset = Nivel.objects.all().prefetch_related("ejercicios__opciones", "ejercicios__audios")
    lookup_field = "nivel_id"


class EjercicioListView(StaffWriteAuthenticatedReadMixin, generics.ListCreateAPIView):
    serializer_class = EjercicioSerializer

    def get_queryset(self):
        qs = Ejercicio.objects.all().prefetch_related("opciones", "audios").select_related("nivel")
        nivel_id = self.request.query_params.get("nivel")
        return qs.filter(nivel_id=nivel_id) if nivel_id else qs

    def get_serializer_class(self):
        if self.request.method not in SAFE_METHODS:
            return EjercicioCreateSerializer
        return self.serializer_class


class EjercicioDetailView(StaffWriteAuthenticatedReadMixin, generics.RetrieveUpdateAPIView):
    serializer_class = EjercicioSerializer
    queryset = Ejercicio.objects.all().prefetch_related("opciones", "audios").select_related("nivel")
    lookup_field = "ejercicio_id"

    def get_serializer_class(self):
        if self.request.method not in SAFE_METHODS:
            return EjercicioUpdateSerializer
        return self.serializer_class

