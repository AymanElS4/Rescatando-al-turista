from django.db import transaction
from rest_framework import generics, permissions, serializers, status
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Avatar, AvatarElemento, Elemento, RegistroInsignia, Tienda
from .serializers import (
    AvatarElementoSerializer,
    AvatarElementoUpdateSerializer,
    AvatarSerializer,
    RegistroInsigniaSerializer,
    TiendaSerializer,
)


DEFAULT_AVATAR_ELEMENT_KEYS = (
    "head_chullo",
    "shirt_white",
    "pants_blue",
    "skin_default",
)


def ensure_default_avatar_elements(avatar):
    default_elements = list(
        Elemento.objects.filter(recurso_visual__in=DEFAULT_AVATAR_ELEMENT_KEYS)
    )
    if not default_elements:
        return

    existing_element_ids = set(
        AvatarElemento.objects.filter(
            avatar=avatar,
            elemento_id__in=default_elements,
        ).values_list("elemento_id_id", flat=True)
    )
    equipped_categories = set(
        AvatarElemento.objects.filter(
            avatar=avatar,
            equipado=True,
        ).values_list("categoria", flat=True)
    )

    for elemento in default_elements:
        if elemento.elemento_id in existing_element_ids:
            continue
        categoria = elemento.categoria or "ESTETICO"
        should_equip = categoria not in equipped_categories
        AvatarElemento.objects.get_or_create(
            avatar=avatar,
            elemento_id=elemento,
            defaults={
                "nombre": elemento.nombre or "Elemento estético",
                "categoria": categoria,
                "equipado": should_equip,
            },
        )
        if should_equip:
            equipped_categories.add(categoria)


@transaction.atomic
def get_or_create_avatar_with_defaults(user):
    avatar, created = Avatar.objects.get_or_create(jugador=user)
    avatar = Avatar.objects.select_for_update().get(pk=avatar.pk)
    ensure_default_avatar_elements(avatar)
    return avatar, created


class AvatarMeView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        avatar, _ = get_or_create_avatar_with_defaults(request.user)
        return Response(AvatarSerializer(avatar).data)

    def post(self, request):
        avatar, created = get_or_create_avatar_with_defaults(request.user)
        return Response(
            AvatarSerializer(avatar).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class AvatarElementoCreateInputSerializer(serializers.Serializer):
    elemento_id = serializers.UUIDField()


@transaction.atomic
def purchase_element(user, elemento):
    if elemento.tienda_id is None:
        raise ValidationError({"elemento_id": "Este elemento no está disponible en la tienda."})

    avatar, _ = Avatar.objects.get_or_create(jugador=user)
    avatar = Avatar.objects.select_for_update().get(pk=avatar.pk)
    ensure_default_avatar_elements(avatar)
    owned_element = AvatarElemento.objects.filter(
        avatar=avatar,
        elemento_id=elemento,
    ).first()
    if owned_element:
        return avatar, owned_element, False
    if avatar.soles < elemento.precio_soles:
        raise ValidationError({"soles": "No tienes suficientes soles para comprar este elemento."})

    owned_element = AvatarElemento.objects.create(
        avatar=avatar,
        elemento_id=elemento,
        nombre=elemento.nombre or "Elemento estético",
        categoria=elemento.categoria or "ESTETICO",
    )
    avatar.soles -= elemento.precio_soles
    avatar.save(update_fields=("soles", "actualizado_en"))
    return avatar, owned_element, True


class ShopListView(generics.ListAPIView):
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = TiendaSerializer
    queryset = Tienda.objects.prefetch_related("elementos").order_by("nombre")


class ElementoPurchaseView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    @transaction.atomic
    def post(self, request, elemento_id):
        try:
            elemento = Elemento.objects.get(pk=elemento_id)
        except Elemento.DoesNotExist:
            raise NotFound("Elemento no encontrado.")
        avatar, owned_element, purchased = purchase_element(request.user, elemento)
        return Response({
            "elemento": AvatarElementoSerializer(owned_element).data,
            "comprado": purchased,
            "soles": avatar.soles,
        })


class AvatarElementoCreateView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        input_serializer = AvatarElementoCreateInputSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)
        try:
            elemento = Elemento.objects.get(pk=input_serializer.validated_data["elemento_id"])
        except Elemento.DoesNotExist:
            raise NotFound("Elemento no encontrado.")
        avatar, owned_element, purchased = purchase_element(request.user, elemento)
        return Response({
            "elemento": AvatarElementoSerializer(owned_element).data,
            "nuevo": purchased,
            "soles": avatar.soles,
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
