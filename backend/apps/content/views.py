from rest_framework import generics
from rest_framework.permissions import SAFE_METHODS, IsAdminUser, IsAuthenticated

from .models import Ejercicio, Nivel
from .activity_serializers import EjercicioActivityAdminSerializer, EjercicioAdminReadSerializer
from .serializers import (
    ExerciseHasAttempts,
    EjercicioSerializer,
    NivelDetailSerializer,
    NivelSerializer,
)


class NivelAdminDetailSerializer(NivelDetailSerializer):
    ejercicios = EjercicioAdminReadSerializer(many=True, read_only=True)

    class Meta(NivelDetailSerializer.Meta):
        fields = NivelDetailSerializer.Meta.fields


class StaffWriteAuthenticatedReadMixin:
    def get_permissions(self):
        permission_class = (
            IsAuthenticated if self.request.method in SAFE_METHODS else IsAdminUser
        )
        return [permission_class()]


def _exercise_queryset():
    return (
        Ejercicio.objects.all()
        .select_related("nivel", "sopa_letras", "unir_lineas", "busqueda_objetos")
        .prefetch_related(
            "opciones", "audios", "sopa_letras__palabras",
            "unir_lineas__elementos", "unir_lineas__enunciados__audio",
            "unir_lineas__enunciados__solucion", "busqueda_objetos__objetos",
        )
    )


class NivelListView(StaffWriteAuthenticatedReadMixin, generics.ListCreateAPIView):
    serializer_class = NivelSerializer

    def get_queryset(self):
        return Nivel.objects.all().prefetch_related("ejercicios__opciones", "ejercicios__audios")


class NivelDetailView(StaffWriteAuthenticatedReadMixin, generics.RetrieveUpdateAPIView):
    serializer_class = NivelDetailSerializer
    queryset = Nivel.objects.all().prefetch_related(
        "ejercicios__opciones",
        "ejercicios__audios",
        "ejercicios__sopa_letras__palabras",
        "ejercicios__unir_lineas__elementos",
        "ejercicios__unir_lineas__enunciados__audio",
        "ejercicios__unir_lineas__enunciados__solucion",
        "ejercicios__busqueda_objetos__objetos",
    )
    lookup_field = "nivel_id"

    def get_serializer_class(self):
        if self.request.method in SAFE_METHODS and self.request.user.is_staff:
            return NivelAdminDetailSerializer
        return self.serializer_class


class EjercicioListView(StaffWriteAuthenticatedReadMixin, generics.ListCreateAPIView):
    serializer_class = EjercicioSerializer

    def get_queryset(self):
        qs = _exercise_queryset()
        nivel_id = self.request.query_params.get("nivel")
        return qs.filter(nivel_id=nivel_id) if nivel_id else qs

    def get_serializer_class(self):
        if self.request.method not in SAFE_METHODS:
            return EjercicioActivityAdminSerializer
        if self.request.user.is_staff:
            return EjercicioAdminReadSerializer
        return EjercicioSerializer


class EjercicioDetailView(StaffWriteAuthenticatedReadMixin, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = EjercicioSerializer
    queryset = _exercise_queryset()
    lookup_field = "ejercicio_id"

    def get_serializer_class(self):
        if self.request.method not in SAFE_METHODS:
            return EjercicioActivityAdminSerializer
        if self.request.user.is_staff:
            return EjercicioAdminReadSerializer
        return EjercicioSerializer

    def perform_destroy(self, instance):
        if instance.intentos.exists():
            raise ExerciseHasAttempts()
        instance.delete()

