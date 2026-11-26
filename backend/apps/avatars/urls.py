from django.urls import path

from .views import (
    AvatarElementoCreateView,
    AvatarElementoUpdateView,
    AvatarMeView,
    ElementoPurchaseView,
    MyBadgesView,
    ShopListView,
)

urlpatterns = [
    path("me/", AvatarMeView.as_view(), name="avatar-me"),
    path("shop/", ShopListView.as_view(), name="shop-list"),
    path(
        "shop/elements/<uuid:elemento_id>/purchase/",
        ElementoPurchaseView.as_view(),
        name="shop-element-purchase",
    ),
    path("elements/", AvatarElementoCreateView.as_view(), name="avatar-element-create"),
    path(
        "elements/<uuid:avatar_elemento_id>/",
        AvatarElementoUpdateView.as_view(),
        name="avatar-element-update",
    ),
    path("badges/", MyBadgesView.as_view(), name="avatar-badges"),
]
