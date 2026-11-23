from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient


class LoginTokenTests(TestCase):
    def test_login_returns_tokens_for_custom_user_primary_key(self):
        user_model = get_user_model()
        user_model.objects.create_user(
            email="jugador@example.com",
            password="secure-password-123",
            nombre="Jugador",
        )

        response = APIClient().post(
            reverse("token_obtain_pair"),
            {
                "email": "jugador@example.com",
                "password": "secure-password-123",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
