from django.urls import path

from .views import (
    OfflineLevelPackageView,
    OfflineLevelValidationView,
    SyncAttemptsView,
    SyncHistoryView,
)

urlpatterns = [
    path("attempts/", SyncAttemptsView.as_view(), name="sync-attempts"),
    path("levels/<uuid:nivel_id>/package/", OfflineLevelPackageView.as_view(), name="offline-level-package"),
    path("levels/<uuid:nivel_id>/validation/", OfflineLevelValidationView.as_view(), name="offline-level-validation"),
    path("history/", SyncHistoryView.as_view(), name="sync-history"),
]
