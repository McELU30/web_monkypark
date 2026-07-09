from django.core.management.base import BaseCommand
from portal.models import Activity

class Command(BaseCommand):
    help = 'Seeds the database with initial activities for Monkey Park Huaraz'

    def handle(self, *args, **kwargs):
        self.stdout.write("Eliminando actividades existentes...")
        Activity.objects.all().delete()

        activities_data = [
            {
                'key': 'canopy',
                'name': 'Zona Arcade',
                'description': 'Diversión clásica con máquinas arcade, básquet y carreras.',
                'details': 'Disfruta de una amplia variedad de máquinas arcade tradicionales y modernas. Desde clásicos retro hasta simuladores de velocidad de última generación y juegos de destreza.',
                'price': 15.00,
                'duration': '60 min',
                'difficulty': 'Fácil',
                'safety_info': 'Pases individuales por hora. Apto para todas las edades. Menores de 5 años deben estar acompañados de un adulto.',
                'image_url': '/static/portal/images/1.png'
            },
            {
                'key': 'zipline',
                'name': 'Sala de Juegos Virtuales',
                'description': 'Experiencias inmersivas de realidad virtual y simuladores 3D.',
                'details': 'Equipamiento VR de alta tecnología con múltiples juegos cooperativos e individuales. Siéntete dentro del juego con nuestros simuladores de movimiento y cascos de realidad virtual.',
                'price': 25.00,
                'duration': '45 min',
                'difficulty': 'Moderado',
                'safety_info': 'Uso de cascos VR. No recomendado para personas propensas a mareos por movimiento o con epilepsia fotosensible.',
                'image_url': '/static/portal/images/4.png'
            },
            {
                'key': 'hanging_bridge',
                'name': 'Zona Deportiva',
                'description': 'Cancha de fútbol indoor y aro de básquetbol para retos activos.',
                'details': 'Cancha sintética de mini-fútbol equipada con césped de alta calidad y un aro de básquetbol reglamentario. Ideal para retar a tus amigos o practicar tiros en un entorno seguro.',
                'price': 20.00,
                'duration': '45 min',
                'difficulty': 'Fácil',
                'safety_info': 'Calzado deportivo obligatorio. Prohibido el uso de calzado con cocos de metal o zapatos de calle que dañen el césped.',
                'image_url': '/static/portal/images/3.png'
            },
            {
                'key': 'climbing_wall',
                'name': 'Sala de Juegos',
                'description': 'Mesa de billar, futbolín y hockey de aire para toda la familia.',
                'details': 'Un espacio relajante y divertido equipado con mesas de futbolín profesional, mesas de billar de alta gama y dinámicos tableros de hockey de aire. Diversión asegurada para todas las edades.',
                'price': 12.00,
                'duration': '30 min',
                'difficulty': 'Fácil',
                'safety_info': 'Uso respetuoso del equipamiento. No sentarse sobre las mesas de juego y devolver los tacos y bolas al terminar.',
                'image_url': '/static/portal/images/2.png'
            },
            {
                'key': 'extreme_swing',
                'name': 'Comedor',
                'description': 'Cafetería y área de comida para recargar energías.',
                'details': 'Relájate y disfruta de deliciosos snacks, bebidas heladas, café caliente y pizzas familiares en nuestra zona de comedor. El lugar ideal para descansar después de jugar.',
                'price': 30.00,
                'duration': 'Acceso Libre',
                'difficulty': 'Fácil',
                'safety_info': 'Consumo obligatorio dentro del área asignada. Mantener la limpieza y depositar la basura en los tachos.',
                'image_url': '/static/portal/images/5.png'
            }
        ]

        for data in activities_data:
            activity = Activity.objects.create(**data)
            self.stdout.write(self.style.SUCCESS(f"Actividad creada: {activity.name}"))

        self.stdout.write(self.style.SUCCESS("Base de datos sembrada con éxito."))
