from django.urls import path

from .views import AvatarElementoCreateView, AvatarMeView, MyBadgesView

urlpatterns = [
    path("me/", AvatarMeView.as_view(), name="avatar-me"),
    path("elements/", AvatarElementoCreateView.as_view(), name="avatar-element-create"),
    path("badges/", MyBadgesView.as_view(), name="avatar-badges"),
]
