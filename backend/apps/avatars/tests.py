from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient


class AvatarCreationAPITests(TestCase):
    def test_authenticated_user_can_create_avatar_idempotently(self):
        user = get_user_model().objects.create_user(
            email="jugador@example.com",
            password="secure-password-123",
            nombre="Jugador",
        )
        client = APIClient()
        client.force_authenticate(user)

        first_response = client.post(reverse("avatar-me"), {}, format="json")
        second_response = client.post(reverse("avatar-me"), {}, format="json")

        self.assertEqual(first_response.status_code, 201)
        self.assertEqual(second_response.status_code, 200)
        self.assertEqual(
            first_response.data["avatar_id"],
            second_response.data["avatar_id"],
        )
