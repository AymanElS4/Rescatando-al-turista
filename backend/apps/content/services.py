from django.conf import settings

class SupabaseStorageService:
    """Genera URLs públicas de recursos. La carga de archivos se conectará en una etapa posterior."""
    @staticmethod
    def public_url(storage_path: str) -> str:
        if not storage_path or not settings.SUPABASE_URL:
            return ""
        bucket = settings.SUPABASE_BUCKET
        clean_path = storage_path.lstrip("/")
        return f"{settings.SUPABASE_URL}/storage/v1/object/public/{bucket}/{clean_path}"
