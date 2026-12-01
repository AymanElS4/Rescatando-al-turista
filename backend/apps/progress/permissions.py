from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsOwnerOrReadOnly(BasePermission):
    """Permite lectura y escritura únicamente sobre objetos del usuario autenticado."""
    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return getattr(obj, "jugador_id", None) == request.user.pk
        return getattr(obj, "jugador_id", None) == request.user.pk