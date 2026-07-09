# pyrefly: ignore [missing-import]
from django.contrib import admin
from .models import Activity, Booking

@admin.register(Activity)
class ActivityAdmin(admin.ModelAdmin):
    list_display = ('name', 'key', 'price', 'duration', 'difficulty')
    prepopulated_fields = {'key': ('name',)}
    search_fields = ('name', 'key')
    list_filter = ('difficulty',)

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('reference_code', 'customer_name', 'email', 'phone', 'activity', 'booking_date', 'number_of_participants', 'total_price', 'status')
    search_fields = ('reference_code', 'customer_name', 'email', 'phone')
    list_filter = ('status', 'booking_date', 'activity')
    readonly_fields = ('reference_code', 'total_price', 'created_at')
