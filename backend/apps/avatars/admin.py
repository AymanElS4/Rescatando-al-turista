from django.contrib import admin

from .models import Avatar, AvatarElemento, Elemento, Insignia, RegistroInsignia, Tienda


@admin.register(Avatar)
class AvatarAdmin(admin.ModelAdmin):
    list_display = ("jugador", "soles", "actualizado_en")
    search_fields = ("jugador__email",)


@admin.register(Tienda)
class TiendaAdmin(admin.ModelAdmin):
    list_display = ("nombre",)
    search_fields = ("nombre",)


@admin.register(Elemento)
class ElementoAdmin(admin.ModelAdmin):
    list_display = ("nombre", "categoria", "tienda", "precio_soles")
    list_filter = ("tienda", "categoria")
    search_fields = ("nombre", "categoria")


@admin.register(AvatarElemento)
class AvatarElementoAdmin(admin.ModelAdmin):
    list_display = ("avatar", "elemento_id", "nombre", "categoria", "equipado")
    list_filter = ("equipado", "categoria")
    search_fields = ("nombre", "categoria")


@admin.register(Insignia)
class InsigniaAdmin(admin.ModelAdmin):
    list_display = ("nombre", "recurso_visual")
    search_fields = ("nombre",)


@admin.register(RegistroInsignia)
class RegistroInsigniaAdmin(admin.ModelAdmin):
    list_display = ("jugador", "insignia", "fecha_obtencion")