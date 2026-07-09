from django.urls import path
from . import views

app_name = 'portal'

urlpatterns = [
    path('', views.home_view, name='home'),
    path('api/actividad/<slug:key>/', views.activity_detail_json, name='activity_detail_json'),
    path('reservar/', views.booking_view, name='booking'),
    path('reserva-exitosa/<str:reference_code>/', views.booking_success_view, name='booking_success'),
]
