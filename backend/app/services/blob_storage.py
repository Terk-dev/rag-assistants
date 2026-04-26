"""
Azure Blob Storage service — backup de documentos originales.
Si no hay credenciales configuradas, las operaciones se saltan silenciosamente.
"""
from app.config import settings


def has_azure_blob() -> bool:
    conn = settings.azure_storage_connection_string
    return bool(conn and "AccountKey=" in conn and "..." not in conn)


def _get_container_client():
    from azure.storage.blob import BlobServiceClient
    service_client = BlobServiceClient.from_connection_string(settings.azure_storage_connection_string)
    container_client = service_client.get_container_client(settings.azure_storage_container)
    try:
        container_client.create_container()
    except Exception:
        pass  # El contenedor ya existe
    return container_client


def upload_to_blob(content: bytes, blob_name: str) -> str | None:
    """Sube el archivo al blob y devuelve la URL, o None si falla/no está configurado."""
    if not has_azure_blob():
        return None
    try:
        container_client = _get_container_client()
        blob_client = container_client.get_blob_client(blob_name)
        blob_client.upload_blob(content, overwrite=True)
        url = blob_client.url
        print(f"✅ Documento '{blob_name}' subido a Azure Blob Storage")
        return url
    except Exception as e:
        print(f"⚠️  No se pudo subir a Azure Blob Storage: {e}")
        return None


def delete_from_blob(blob_name: str) -> None:
    """Borra el archivo del blob. No lanza excepción si falla."""
    if not has_azure_blob():
        return
    try:
        container_client = _get_container_client()
        container_client.delete_blob(blob_name)
        print(f"🗑️  Documento '{blob_name}' eliminado de Azure Blob Storage")
    except Exception as e:
        print(f"⚠️  No se pudo eliminar de Azure Blob Storage: {e}")
