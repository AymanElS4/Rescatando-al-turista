from django.contrib import admin

# Register your models here.
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):

    model = User

    ordering = ("email",)

    list_display = (
        "jugador_id",
        "email",
        "nombre",
        "fecha_registro",
        "is_active"
    )

    search_fields = (
        "email",
        "nombre"
    )

    fieldsets = (
        (None, {
            "fields": (
                "email",
                "password"
            )
        }),

        ("Información del jugador", {
            "fields": (
                "nombre",
                "fecha_registro"
            )
        }),

        ("Permisos", {
            "fields": (
                "is_active",
                "is_staff",
                "is_superuser",
                "groups",
                "user_permissions"
            )
        }),
    )

    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": (
                "email",
                "nombre",
                "password1",
                "password2",
                "is_staff",
                "is_superuser"
            ),
        }),
    )