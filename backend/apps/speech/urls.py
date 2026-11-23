from django.urls import path
from .views import EvaluateSpeechView
urlpatterns = [path("evaluate/", EvaluateSpeechView.as_view(), name="evaluate-speech")]