from django.urls import path
from . import access, views

urlpatterns = [
    path("access/", access.RequestAccess.as_view()),
    path("access/<uuid:request_id>/approve/", access.ApproveAccess.as_view()),
    path("access/<uuid:request_id>/reject/", access.RejectAccess.as_view()),
    path("access/trust/", access.ManageTrust.as_view()),
    path("unlock/", views.Unlock.as_view()),
    path("lock/", views.Lock.as_view()),
    path("catalog/", views.Catalog.as_view()),
    path("companies/", views.Companies.as_view()),
    path("entries/", views.Create.as_view()),
    path("entries/<uuid:pk>/open/", views.Open.as_view()),
    path("entries/<uuid:pk>/save/", views.Update.as_view()),
    path("entries/<uuid:pk>/remove/", views.Remove.as_view()),
]
