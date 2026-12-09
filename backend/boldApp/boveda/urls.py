from django.urls import path
from . import views

urlpatterns = [
    path("unlock/", views.Unlock.as_view()),
    path("lock/", views.Lock.as_view()),
    path("catalog/", views.Catalog.as_view()),
    path("companies/", views.Companies.as_view()),
    path("entries/", views.Create.as_view()),
    path("entries/<uuid:pk>/open/", views.Open.as_view()),
    path("entries/<uuid:pk>/save/", views.Update.as_view()),
    path("entries/<uuid:pk>/remove/", views.Remove.as_view()),
]
