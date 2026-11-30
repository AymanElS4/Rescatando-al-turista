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

    def test_login_rejects_an_incorrect_password(self):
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
                "password": "incorrect-password",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 401)
        self.assertNotIn("access", response.data)

    def test_registration_creates_a_user_that_can_log_in(self):
        client = APIClient()
        registration = client.post(
            reverse("register"),
            {
                "nombre": "Nueva jugadora",
                "email": "nueva@example.com",
                "password": "secure-password-123",
            },
            format="json",
        )

        self.assertEqual(registration.status_code, 201)
        self.assertEqual(registration.data["email"], "nueva@example.com")
        user = get_user_model().objects.get(email="nueva@example.com")
        self.assertTrue(user.check_password("secure-password-123"))

        login = client.post(
            reverse("token_obtain_pair"),
            {"email": "nueva@example.com", "password": "secure-password-123"},
            format="json",
        )

        self.assertEqual(login.status_code, 200)
        self.assertIn("access", login.data)
        self.assertIn("refresh", login.data)
