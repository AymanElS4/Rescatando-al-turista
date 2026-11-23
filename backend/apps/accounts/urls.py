from django.urls import path
from .views import PerfilView, RegistroView

urlpatterns = [
    path(
        "register/",
        RegistroView.as_view(),
        name="register"
    ),
    path("profile/", PerfilView.as_view(), name="profile"),
]