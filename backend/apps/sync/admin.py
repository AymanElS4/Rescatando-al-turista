from django.contrib import admin
from .models import LoteSincronizacion

@admin.register(LoteSincronizacion)
class LoteSincronizacionAdmin(admin.ModelAdmin):
    list_display = ("jugador", "clave_idempotencia", "cantidad_recibida", "cantidad_procesada", "recibido_en")
    search_fields = ("jugador__email",)