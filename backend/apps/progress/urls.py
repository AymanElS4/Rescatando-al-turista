from django.urls import path
from .views import (
    FinalizeLevelView,
    MyAttemptListView,
    MyLevelRecordsView,
    MyProgressListView,
    MyProgressResetHistoryView,
    ResetLevelView,
    StartLevelView,
    SubmitAttemptView,
)

urlpatterns = [
    path("levels/", MyProgressListView.as_view(), name="my-progress"),
    path("attempts/", MyAttemptListView.as_view(), name="my-attempts"),
    path("attempts/submit/", SubmitAttemptView.as_view(),
         name="submit-attempt"),
    path("records/", MyLevelRecordsView.as_view(), name="level-records"),
    path("resets/", MyProgressResetHistoryView.as_view(),
         name="progress-reset-history"),
    path("levels/<uuid:nivel_id>/start/", StartLevelView.as_view(),
         name="start-level"),
    path("levels/<uuid:nivel_id>/reset/", ResetLevelView.as_view(),
         name="reset-level"),
    path("levels/<uuid:nivel_id>/finalize/", FinalizeLevelView.as_view(),
         name="finalize-level"),
]
