from django.urls import path
from .views import MyProgressListView, MyAttemptListView, MyLevelRecordsView, StartLevelView, SubmitAttemptView, FinalizeLevelView

urlpatterns = [
    path("levels/", MyProgressListView.as_view(), name="my-progress"),
    path("attempts/", MyAttemptListView.as_view(), name="my-attempts"),
    path("attempts/submit/", SubmitAttemptView.as_view(), name="submit-attempt"),
    path("records/", MyLevelRecordsView.as_view(), name="level-records"),
    path("levels/<uuid:nivel_id>/start/", StartLevelView.as_view(), name="start-level"),
    path("levels/<uuid:nivel_id>/finalize/", FinalizeLevelView.as_view(), name="finalize-level"),
]
