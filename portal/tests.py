from django.test import TestCase
from django.urls import reverse
from portal.models import Activity, Booking
from datetime import date

class PortalTests(TestCase):
    def setUp(self):
        # Create a test activity
        self.activity = Activity.objects.create(
            key='canopy-test',
            name='Canopy de Prueba',
            description='Una descripción corta para pruebas.',
            details='Detalles de prueba completos.',
            price=50.00,
            duration='30 min',
            difficulty='Fácil',
            safety_info='Lentes de protección requeridos.',
            image_url='/static/portal/images/canopy.jpg'
        )

    def test_activity_creation(self):
        """Test the Activity model creation and string representation"""
        self.assertEqual(self.activity.name, 'Canopy de Prueba')
        self.assertEqual(str(self.activity), 'Canopy de Prueba')
        self.assertEqual(self.activity.key, 'canopy-test')

    def test_booking_creation(self):
        """Test the Booking model, including reference_code generation"""
        booking = Booking.objects.create(
            customer_name='Carlos Ruiz',
            email='carlos@test.com',
            phone='999888777',
            activity=self.activity,
            booking_date=date(2026, 8, 15),
            number_of_participants=3,
            total_price=150.00
        )
        self.assertTrue(booking.reference_code.startswith('MP-'))
        self.assertEqual(len(booking.reference_code), 9) # 'MP-' + 6 hex chars = 9
        self.assertEqual(booking.status, 'CONFIRMED')
        self.assertEqual(str(booking), f"Reserva {booking.reference_code} - Carlos Ruiz")

    def test_home_view(self):
        """Test the home page rendering and content inclusion"""
        response = self.client.get(reverse('portal:home'))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'portal/home.html')
        self.assertContains(response, 'Canopy de Prueba')

    def test_activity_detail_json_view(self):
        """Test the API endpoint returning JSON activity details"""
        response = self.client.get(reverse('portal:activity_detail_json', kwargs={'key': 'canopy-test'}))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'application/json')
        data = response.json()
        self.assertEqual(data['name'], 'Canopy de Prueba')
        self.assertEqual(data['price'], 50.0)

    def test_activity_detail_json_404(self):
        """Test that requesting a non-existent activity returns 404"""
        response = self.client.get(reverse('portal:activity_detail_json', kwargs={'key': 'invalid-key'}))
        self.assertEqual(response.status_code, 404)

    def test_booking_submission(self):
        """Test booking submission with valid inputs (POST request)"""
        url = reverse('portal:booking')
        post_data = {
            'customer_name': 'Ana Belen',
            'email': 'ana@test.com',
            'phone': '987654321',
            'activity': self.activity.id,
            'booking_date': '2026-08-20',
            'number_of_participants': 2
        }
        response = self.client.post(url, post_data)
        
        # Should redirect to booking success page
        self.assertEqual(response.status_code, 302)
        
        # Verify booking in database
        booking = Booking.objects.get(customer_name='Ana Belen')
        self.assertEqual(booking.total_price, 100.00) # 50 * 2 = 100
        
        # Check target redirect path
        success_url = reverse('portal:booking_success', kwargs={'reference_code': booking.reference_code})
        self.assertRedirects(response, success_url)
