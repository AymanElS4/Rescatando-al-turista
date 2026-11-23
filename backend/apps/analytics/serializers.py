from rest_framework import serializers
from .models import EventoJugador

class EventoJugadorInputSerializer(serializers.Serializer):
    evento_id = serializers.UUIDField(required=False)
    tipo = serializers.ChoiceField(choices=EventoJugador.Tipo.choices)
    datos = serializers.JSONField(required=False)
    fecha_cliente = serializers.DateTimeField(required=False, allow_null=True)

class EventoJugadorSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventoJugador
        fields = ("evento_id", "tipo", "datos", "fecha_cliente", "recibido_en")
        read_only_fields = fields
