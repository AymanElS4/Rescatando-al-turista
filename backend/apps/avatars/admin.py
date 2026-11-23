from django.contrib import admin

from .models import Avatar, AvatarElemento, Insignia, RegistroInsignia


@admin.register(Avatar)
class AvatarAdmin(admin.ModelAdmin):
    list_display = ("jugador", "actualizado_en")
    search_fields = ("jugador__email",)


@admin.register(AvatarElemento)
class AvatarElementoAdmin(admin.ModelAdmin):
    list_display = ("avatar", "elemento_id", "nombre", "categoria")
    search_fields = ("nombre", "categoria")


@admin.register(Insignia)
class InsigniaAdmin(admin.ModelAdmin):
    list_display = ("nombre", "recurso_visual")
    search_fields = ("nombre",)


@admin.register(RegistroInsignia)
class RegistroInsigniaAdmin(admin.ModelAdmin):
    list_display = ("jugador", "insignia", "fecha_obtencion")