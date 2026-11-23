from django.contrib import admin
from .models import Nivel, Ejercicio, Opcion, AudioMaterial


class OpcionInline(admin.TabularInline):
    model = Opcion
    extra = 2

@admin.register(Nivel)
class NivelAdmin(admin.ModelAdmin):
    list_display = ("numero", "titulo", "descripcion")
    search_fields = ("titulo", "descripcion")

@admin.register(Ejercicio)
class EjercicioAdmin(admin.ModelAdmin):
    list_display = ("nivel", "tipo", "orden", "obligatorio", "idioma")
    list_filter = ("tipo", "obligatorio", "nivel")
    search_fields = ("enunciado", "instruccion")
    inlines = (OpcionInline,)

@admin.register(AudioMaterial)
class AudioMaterialAdmin(admin.ModelAdmin):
    list_display = ("ejercicio", "ruta_recurso", "formato", "duracion_segundos", "idioma")
    list_filter = ("formato", "idioma")