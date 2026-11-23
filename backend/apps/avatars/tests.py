from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Avatar, AvatarElemento


class AvatarCreationAPITests(TestCase):
    def authenticated_client(self, user, password):
        client = APIClient()
        response = client.post(
            reverse("token_obtain_pair"),
            {"email": user.email, "password": password},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        return client

    def test_authenticated_user_can_create_avatar_idempotently(self):
        user = get_user_model().objects.create_user(
            email="jugador@example.com",
            password="secure-password-123",
            nombre="Jugador",
        )
        client = self.authenticated_client(user, "secure-password-123")

        first_response = client.post(reverse("avatar-me"), {}, format="json")
        second_response = client.post(reverse("avatar-me"), {}, format="json")

        self.assertEqual(first_response.status_code, 201)
        self.assertEqual(second_response.status_code, 200)
        self.assertEqual(
            first_response.data["avatar_id"],
            second_response.data["avatar_id"],
        )

    def test_user_can_update_only_their_own_avatar_element(self):
        user_model = get_user_model()
        owner = user_model.objects.create_user(
            email="owner@example.com",
            password="secure-password-123",
            nombre="Owner",
        )
        other_user = user_model.objects.create_user(
            email="other@example.com",
            password="secure-password-123",
            nombre="Other",
        )
        avatar = Avatar.objects.create(jugador=owner)
        element = AvatarElemento.objects.create(
            avatar=avatar,
            elemento_id="12345678-1234-5678-1234-567812345678",
            nombre="Sombrero",
            categoria="accesorio",
            recurso_visual="hat.png",
        )
        client = self.authenticated_client(owner, "secure-password-123")

        response = client.patch(
            reverse(
                "avatar-element-update",
                kwargs={"avatar_elemento_id": element.avatar_elemento_id},
            ),
            {"nombre": "Sombrero azul", "recurso_visual": "blue-hat.png"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        element.refresh_from_db()
        self.assertEqual(element.nombre, "Sombrero azul")
        self.assertEqual(element.recurso_visual, "blue-hat.png")

        client = self.authenticated_client(other_user, "secure-password-123")
        unauthorized_response = client.patch(
            reverse(
                "avatar-element-update",
                kwargs={"avatar_elemento_id": element.avatar_elemento_id},
            ),
            {"nombre": "Cambio ajeno"},
            format="json",
        )

        self.assertEqual(unauthorized_response.status_code, 404)
        element.refresh_from_db()
        self.assertEqual(element.nombre, "Sombrero azul")
