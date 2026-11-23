import uuid
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import EventoJugador
from .serializers import EventoJugadorInputSerializer, EventoJugadorSerializer
from .services import AnalyticsService

class DashboardView(APIView):
    permission_classes = (IsAuthenticated,)
    def get(self, request):
        return Response(AnalyticsService.dashboard(request.user))

class TrackEventView(APIView):
    permission_classes = (IsAuthenticated,)
    def post(self, request):
        serializer = EventoJugadorInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        event_id = data.get("evento_id") or uuid.uuid4()
        event, created = EventoJugador.objects.get_or_create(
            evento_id=event_id,
            defaults={
                "jugador": request.user,
                "tipo": data["tipo"],
                "datos": data.get("datos", {}),
                "fecha_cliente": data.get("fecha_cliente"),
            }
        )
        if event.jugador_id != request.user.pk:
            from rest_framework.exceptions import ValidationError
            raise ValidationError("El identificador del evento pertenece a otro usuario.")
        return Response(EventoJugadorSerializer(event).data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)