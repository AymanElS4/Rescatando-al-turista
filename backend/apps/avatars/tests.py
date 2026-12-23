from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Avatar, AvatarElemento, Elemento, Tienda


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
        catalog_element = Elemento.objects.create(
            elemento_id="12345678-1234-5678-1234-567812345678",
            recurso_visual="hat.png",
        )
        element = AvatarElemento.objects.create(
            avatar=avatar,
            elemento_id=catalog_element,
            nombre="Sombrero",
            categoria="accesorio",
        )
        previous_element = AvatarElemento.objects.create(
            avatar=avatar,
            elemento_id=Elemento.objects.create(
                elemento_id="22345678-1234-5678-1234-567812345678",
                recurso_visual="old-hat.png",
            ),
            nombre="Sombrero anterior",
            categoria="accesorio",
            equipado=True,
        )
        client = self.authenticated_client(owner, "secure-password-123")
        self.assertFalse(element.equipado)

        response = client.patch(
            reverse(
                "avatar-element-update",
                kwargs={"avatar_elemento_id": element.avatar_elemento_id},
            ),
            {"nombre": "Sombrero azul", "recurso_visual": "blue-hat.png", "equipado": True},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        element.refresh_from_db()
        previous_element.refresh_from_db()
        self.assertEqual(element.nombre, "Sombrero azul")
        self.assertTrue(element.equipado)
        self.assertFalse(previous_element.equipado)
        self.assertEqual(element.elemento_id.recurso_visual, "hat.png")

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

    def test_user_can_purchase_store_element_with_soles(self):
        user = get_user_model().objects.create_user(
            email="element-owner@example.com",
            password="secure-password-123",
            nombre="Owner",
        )
        avatar = Avatar.objects.create(jugador=user, soles=75)
        shop = Tienda.objects.get(nombre="Tienda")
        catalog_element = Elemento.objects.create(
            tienda=shop,
            nombre="Sombrero",
            categoria="accesorio",
            recurso_visual="hat.png",
            precio_soles=25,
        )
        client = self.authenticated_client(user, "secure-password-123")

        response = client.post(
            reverse("avatar-element-create"),
            {
                "elemento_id": str(catalog_element.elemento_id),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.assertTrue(response.data["nuevo"])
        self.assertEqual(
            str(response.data["elemento"]["elemento_id"]),
            str(catalog_element.elemento_id),
        )
        self.assertEqual(response.data["elemento"]["recurso_visual"], "hat.png")
        self.assertEqual(response.data["soles"], 50)
        avatar.refresh_from_db()
        self.assertEqual(avatar.soles, 50)
        self.assertEqual(AvatarElemento.objects.filter(avatar__jugador=user).count(), 1)

    def test_shop_lists_elements_and_repeat_purchase_does_not_charge_twice(self):
        user = get_user_model().objects.create_user(
            email="catalog-owner@example.com",
            password="secure-password-123",
            nombre="Owner",
        )
        avatar = Avatar.objects.create(jugador=user, soles=30)
        shop = Tienda.objects.get(nombre="Tienda")
        catalog_element = Elemento.objects.create(
            tienda=shop,
            nombre="Gorra",
            categoria="accesorio",
            recurso_visual="cap.png",
            precio_soles=20,
        )
        client = self.authenticated_client(user, "secure-password-123")

        shop_response = client.get(reverse("shop-list"))
        first_purchase = client.post(
            reverse("shop-element-purchase", kwargs={"elemento_id": catalog_element.elemento_id}),
            {},
            format="json",
        )
        repeat_purchase = client.post(
            reverse("shop-element-purchase", kwargs={"elemento_id": catalog_element.elemento_id}),
            {},
            format="json",
        )

        self.assertEqual(shop_response.status_code, 200)
        self.assertEqual(
            shop_response.data["results"][0]["elementos"][0]["nombre"],
            "Gorra",
        )
        self.assertEqual(first_purchase.status_code, 200, first_purchase.data)
        self.assertTrue(first_purchase.data["comprado"])
        self.assertEqual(first_purchase.data["soles"], 10)
        self.assertEqual(repeat_purchase.status_code, 200, repeat_purchase.data)
        self.assertFalse(repeat_purchase.data["comprado"])
        avatar.refresh_from_db()
        self.assertEqual(avatar.soles, 10)

    def test_user_cannot_acquire_catalog_item_outside_the_shop(self):
        user = get_user_model().objects.create_user(
            email="non-shop-owner@example.com",
            password="secure-password-123",
            nombre="Owner",
        )
        avatar = Avatar.objects.create(jugador=user, soles=100)
        catalog_element = Elemento.objects.create(recurso_visual="hat.png")
        client = self.authenticated_client(user, "secure-password-123")

        response = client.post(
            reverse("avatar-element-create"),
            {"elemento_id": str(catalog_element.elemento_id)},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        avatar.refresh_from_db()
        self.assertEqual(avatar.soles, 100)
        self.assertFalse(AvatarElemento.objects.filter(avatar=avatar).exists())

    def test_seeded_shop_has_only_one_free_default_per_category_and_initializes_new_users(self):
        call_command("seed_default_shop")

        shop_elements = Elemento.objects.filter(tienda__nombre="Tienda de personalización")
        free_elements = sorted(
            shop_elements.filter(precio_soles=0).values_list("categoria", "recurso_visual")
        )
        self.assertEqual(
            free_elements,
            [
                ("head", "head_chullo"),
                ("pants", "pants_blue"),
                ("shirt", "shirt_white"),
                ("skin", "skin_default"),
            ],
        )

        user = get_user_model().objects.create_user(
            email="nuevo-guia@example.com",
            password="secure-password-123",
            nombre="Nuevo",
        )
        client = self.authenticated_client(user, "secure-password-123")

        me_response = client.get(reverse("avatar-me"))
        self.assertEqual(me_response.status_code, 200)
        self.assertEqual(me_response.data["soles"], 0)
        self.assertEqual(len(me_response.data["elementos"]), 4)
        self.assertEqual(
            {(el["categoria"], el["recurso_visual"], el["equipado"]) for el in me_response.data["elementos"]},
            {
                ("head", "head_chullo", True),
                ("shirt", "shirt_white", True),
                ("pants", "pants_blue", True),
                ("skin", "skin_default", True),
            },
        )

    def test_buying_and_switching_items_keeps_purchased_items_and_soles_consistent(self):
        call_command("seed_default_shop")
        user = get_user_model().objects.create_user(
            email="comprador@example.com",
            password="secure-password-123",
            nombre="Comprador",
        )
        Avatar.objects.create(jugador=user, soles=100)
        client = self.authenticated_client(user, "secure-password-123")

        me_response = client.get(reverse("avatar-me"))
        default_shirt = next(
            el for el in me_response.data["elementos"] if el["recurso_visual"] == "shirt_white"
        )
        red_shirt = Elemento.objects.get(recurso_visual="shirt_red")

        buy_red = client.post(
            reverse("shop-element-purchase", kwargs={"elemento_id": red_shirt.elemento_id}),
            {},
            format="json",
        )
        self.assertEqual(buy_red.status_code, 200)
        self.assertTrue(buy_red.data["comprado"])
        self.assertEqual(buy_red.data["soles"], 70)

        equip_red = client.patch(
            reverse(
                "avatar-element-update",
                kwargs={"avatar_elemento_id": buy_red.data["elemento"]["avatar_elemento_id"]},
            ),
            {"equipado": True},
            format="json",
        )
        self.assertEqual(equip_red.status_code, 200)
        self.assertTrue(equip_red.data["equipado"])

        # Switch back to default white shirt; red shirt remains owned and soles stay 70.
        equip_default = client.patch(
            reverse(
                "avatar-element-update",
                kwargs={"avatar_elemento_id": default_shirt["avatar_elemento_id"]},
            ),
            {"equipado": True},
            format="json",
        )
        self.assertEqual(equip_default.status_code, 200)

        after_switch = client.get(reverse("avatar-me"))
        self.assertEqual(after_switch.status_code, 200)
        self.assertEqual(after_switch.data["soles"], 70)
        by_key = {el["recurso_visual"]: el for el in after_switch.data["elementos"]}
        self.assertIn("shirt_red", by_key)
        self.assertFalse(by_key["shirt_red"]["equipado"])
        self.assertTrue(by_key["shirt_white"]["equipado"])
