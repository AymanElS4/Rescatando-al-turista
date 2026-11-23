from django.urls import path
from .views import EvaluateSpeechView, ReconocerAudioView

urlpatterns = [
    path("evaluate/", EvaluateSpeechView.as_view(), name="evaluate-speech"),
    path("recognize/", ReconocerAudioView.as_view(), name="recognize-audio"),
]