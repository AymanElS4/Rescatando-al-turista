from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import Ejercicio, Nivel
from .serializers import EjercicioSerializer, NivelDetailSerializer, NivelSerializer

class NivelListView(generics.ListAPIView):
    serializer_class = NivelSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return Nivel.objects.all().prefetch_related("ejercicios__opciones", "ejercicios__audios")

class NivelDetailView(generics.RetrieveAPIView):
    serializer_class = NivelDetailSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Nivel.objects.all().prefetch_related("ejercicios__opciones", "ejercicios__audios")
    lookup_field = "nivel_id"

class EjercicioListView(generics.ListAPIView):
    serializer_class = EjercicioSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        qs = Ejercicio.objects.all().prefetch_related("opciones", "audios").select_related("nivel")
        nivel_id = self.request.query_params.get("nivel")
        return qs.filter(nivel_id=nivel_id) if nivel_id else qs

class EjercicioDetailView(generics.RetrieveAPIView):
    serializer_class = EjercicioSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Ejercicio.objects.all().prefetch_related("opciones", "audios").select_related("nivel")
    lookup_field = "ejercicio_id"

