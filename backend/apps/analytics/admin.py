from django.contrib import admin
from .models import EventoJugador

@admin.register(EventoJugador)
class EventoJugadorAdmin(admin.ModelAdmin):
    list_display = ("jugador", "tipo", "recibido_en")
    list_filter = ("tipo", "recibido_en")
    search_fields = ("jugador__email",)
