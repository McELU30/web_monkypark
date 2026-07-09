from django.shortcuts import render, redirect
from django.http import JsonResponse, Http404
from django.shortcuts import get_object_or_404
from .models import Activity, Booking
from django.contrib import messages
from datetime import datetime

def home_view(request):
    activities = Activity.objects.all()
    return render(request, 'portal/home.html', {'activities': activities})

def activity_detail_json(request, key):
    activity = get_object_or_404(Activity, key=key)
    data = {
        'key': activity.key,
        'name': activity.name,
        'description': activity.description,
        'details': activity.details,
        'price': float(activity.price),
        'duration': activity.duration,
        'difficulty': activity.difficulty,
        'safety_info': activity.safety_info,
        'image_url': activity.image_url,
    }
    return JsonResponse(data)

def booking_view(request):
    activities = Activity.objects.all()
    selected_activity = None
    
    if request.method == 'POST':
        customer_name = request.POST.get('customer_name')
        email = request.POST.get('email')
        phone = request.POST.get('phone')
        activity_id = request.POST.get('activity')
        booking_date_str = request.POST.get('booking_date')
        participants_str = request.POST.get('number_of_participants')
        
        # Get activity for pre-selection in template if errors occur
        if activity_id and activity_id.isdigit():
            selected_activity = Activity.objects.filter(id=int(activity_id)).first()

        # Validation
        if not all([customer_name, email, phone, activity_id, booking_date_str, participants_str]):
            messages.error(request, "Todos los campos son obligatorios.")
            return render(request, 'portal/booking.html', {
                'activities': activities,
                'selected_activity': selected_activity,
            })
        
        try:
            activity = Activity.objects.get(id=activity_id)
            booking_date = datetime.strptime(booking_date_str, '%Y-%m-%d').date()
            number_of_participants = int(participants_str)
            
            if number_of_participants < 1:
                raise ValueError("El número de participantes debe ser al menos 1.")
                
            total_price = activity.price * number_of_participants
            
            booking = Booking.objects.create(
                customer_name=customer_name,
                email=email,
                phone=phone,
                activity=activity,
                booking_date=booking_date,
                number_of_participants=number_of_participants,
                total_price=total_price,
                status='CONFIRMED'
            )
            return redirect('portal:booking_success', reference_code=booking.reference_code)
            
        except Activity.DoesNotExist:
            messages.error(request, "La actividad seleccionada no es válida.")
        except ValueError as e:
            messages.error(request, str(e) or "Formato de fecha o número de participantes inválido.")

        return render(request, 'portal/booking.html', {
            'activities': activities,
            'selected_activity': selected_activity,
        })
            
    # If GET
    selected_activity_key = request.GET.get('activity')
    if selected_activity_key:
        selected_activity = Activity.objects.filter(key=selected_activity_key).first()

    return render(request, 'portal/booking.html', {
        'activities': activities,
        'selected_activity': selected_activity
    })

def booking_success_view(request, reference_code):
    booking = get_object_or_404(Booking, reference_code=reference_code)
    return render(request, 'portal/booking_success.html', {'booking': booking})
