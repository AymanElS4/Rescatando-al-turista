from django.urls import path

from .views import EjercicioDetailView, EjercicioListView, NivelDetailView, NivelListView

urlpatterns = [
    path("levels/", NivelListView.as_view(), name="level-list"),
    path("levels/<uuid:nivel_id>/", NivelDetailView.as_view(), name="level-detail"),
    path("exercises/", EjercicioListView.as_view(), name="exercise-list"),
    path("exercises/<uuid:ejercicio_id>/", EjercicioDetailView.as_view(), name="exercise-detail"),
]
