# pyrefly: ignore [missing-import]
from django.db import models
import uuid

class Activity(models.Model):
    key = models.SlugField(max_length=50, unique=True, help_text="Identificador único para la actividad en 3D (ej. canopy, zipline)")
    name = models.CharField(max_length=100, verbose_name="Nombre de la Actividad")
    description = models.TextField(help_text="Resumen corto de la actividad")
    details = models.TextField(help_text="Descripción detallada de la experiencia")
    price = models.DecimalField(max_digits=8, decimal_places=2, verbose_name="Precio por persona (PEN)")
    duration = models.CharField(max_length=50, verbose_name="Duración estimada")
    difficulty = models.CharField(max_length=30, verbose_name="Dificultad")
    safety_info = models.TextField(verbose_name="Información de seguridad y requisitos")
    image_url = models.CharField(max_length=200, help_text="Ruta a la imagen de la actividad (ej. /static/portal/images/canopy.jpg)")

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = "Actividad"
        verbose_name_plural = "Actividades"


class Booking(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pendiente'),
        ('CONFIRMED', 'Confirmado'),
        ('CANCELLED', 'Cancelado'),
    ]

    reference_code = models.CharField(max_length=12, unique=True, editable=False)
    customer_name = models.CharField(max_length=150, verbose_name="Nombre completo")
    email = models.EmailField(verbose_name="Correo electrónico")
    phone = models.CharField(max_length=20, verbose_name="Teléfono")
    activity = models.ForeignKey(Activity, on_delete=models.CASCADE, related_name="bookings", verbose_name="Actividad")
    booking_date = models.DateField(verbose_name="Fecha de reserva")
    number_of_participants = models.PositiveIntegerField(default=1, verbose_name="Número de participantes")
    total_price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Precio total (PEN)")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='CONFIRMED', verbose_name="Estado")
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.reference_code:
            self.reference_code = f"MP-{uuid.uuid4().hex[:6].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Reserva {self.reference_code} - {self.customer_name}"

    class Meta:
        verbose_name = "Reserva"
        verbose_name_plural = "Reservas"
