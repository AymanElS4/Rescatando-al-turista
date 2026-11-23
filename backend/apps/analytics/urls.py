from django.urls import path
from .views import DashboardView, TrackEventView
urlpatterns = [
    path("dashboard/", DashboardView.as_view(), name="analytics-dashboard"),
    path("events/", TrackEventView.as_view(), name="track-event"),
]
