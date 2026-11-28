from django.contrib import admin

from .models import (
    Intento,
    IntentoOral,
    IntentoSeleccion,
    IntentoTextoAlternativo,
    ProgresoNivel,
    RegistroNivel,
    ReinicioProgreso,
    ResultadoVerificacionOral,
    Retroalimentacion,
)


@admin.register(RegistroNivel)
class RegistroNivelAdmin(admin.ModelAdmin):
    list_display = ("jugador", "nivel", "fecha_finalizacion", "puntaje_total", "cantidad_aciertos", "cantidad_errores")
    list_filter = ("nivel", "fecha_finalizacion")
    search_fields = ("jugador__email", "nivel__nombre")

@admin.register(ProgresoNivel)
class ProgresoNivelAdmin(admin.ModelAdmin):
    list_display = ("jugador", "nivel", "estado", "fecha_inicio", "fecha_finalizacion")
    list_filter = ("estado", "nivel")
    search_fields = ("jugador__email", "nivel__nombre")

@admin.register(Intento)
class IntentoAdmin(admin.ModelAdmin):
    list_display = ("jugador", "ejercicio", "tipo_intento", "completado", "puntuacion", "fecha_hora", "estado_sincronizacion")
    list_filter = ("tipo_intento", "completado", "estado_sincronizacion")
    search_fields = ("jugador__email", "ejercicio__enunciado")


admin.site.register(IntentoSeleccion)
admin.site.register(IntentoTextoAlternativo)
admin.site.register(IntentoOral)
admin.site.register(ResultadoVerificacionOral)
admin.site.register(Retroalimentacion)
admin.site.register(ReinicioProgreso)
