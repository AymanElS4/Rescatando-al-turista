from django.urls import path

from .views import (
    AvatarElementoCreateView,
    AvatarElementoUpdateView,
    AvatarMeView,
    MyBadgesView,
)

urlpatterns = [
    path("me/", AvatarMeView.as_view(), name="avatar-me"),
    path("elements/", AvatarElementoCreateView.as_view(), name="avatar-element-create"),
    path(
        "elements/<uuid:avatar_elemento_id>/",
        AvatarElementoUpdateView.as_view(),
        name="avatar-element-update",
    ),
    path("badges/", MyBadgesView.as_view(), name="avatar-badges"),
]
