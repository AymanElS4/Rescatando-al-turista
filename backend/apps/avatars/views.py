from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Avatar, AvatarElemento, RegistroInsignia
from .serializers import (
    AvatarElementoSerializer,
    AvatarElementoUpdateSerializer,
    AvatarSerializer,
    RegistroInsigniaSerializer,
)


class AvatarMeView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        avatar, _ = Avatar.objects.get_or_create(jugador=request.user)
        return Response(AvatarSerializer(avatar).data)

    def post(self, request):
        avatar, created = Avatar.objects.get_or_create(jugador=request.user)
        return Response(
            AvatarSerializer(avatar).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class AvatarElementoCreateView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        required = ("elemento_id", "nombre", "categoria", "recurso_visual")
        missing = [field for field in required if field not in request.data]
        if missing:
            raise ValidationError({field: "Este campo es obligatorio." for field in missing})
        avatar, _ = Avatar.objects.get_or_create(jugador=request.user)
        elemento, created = AvatarElemento.objects.get_or_create(
            avatar=avatar,
            elemento_id=request.data["elemento_id"],
            defaults={
                "nombre": request.data["nombre"],
                "categoria": request.data["categoria"],
                "recurso_visual": request.data["recurso_visual"],
            },
        )
        return Response({
            "elemento": AvatarElementoSerializer(elemento).data,
            "nuevo": created,
        })


class AvatarElementoUpdateView(generics.UpdateAPIView):
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = AvatarElementoUpdateSerializer
    lookup_field = "avatar_elemento_id"

    def get_queryset(self):
        return AvatarElemento.objects.filter(avatar__jugador=self.request.user)


class MyBadgesView(generics.ListAPIView):
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = RegistroInsigniaSerializer

    def get_queryset(self):
        return RegistroInsignia.objects.filter(jugador=self.request.user).select_related("insignia")
