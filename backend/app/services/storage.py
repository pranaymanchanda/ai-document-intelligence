import io
from typing import BinaryIO

import boto3
from botocore.exceptions import ClientError
import structlog

from app.config import settings

log = structlog.get_logger()

_s3_client = None
_presign_client = None


def _scheme() -> str:
    return "https" if settings.MINIO_USE_SSL else "http"


def _get_client():
    global _s3_client
    if _s3_client is None:
        _s3_client = boto3.client(
            "s3",
            endpoint_url=f"{_scheme()}://{settings.MINIO_ENDPOINT}",
            aws_access_key_id=settings.MINIO_ACCESS_KEY,
            aws_secret_access_key=settings.MINIO_SECRET_KEY,
            region_name="us-east-1",
        )
    return _s3_client


def _get_presign_client():
    """Client bound to the browser-reachable endpoint, so the signed host in
    presigned URLs matches what the browser requests."""
    global _presign_client
    if _presign_client is None:
        _presign_client = boto3.client(
            "s3",
            endpoint_url=f"{_scheme()}://{settings.MINIO_PUBLIC_ENDPOINT}",
            aws_access_key_id=settings.MINIO_ACCESS_KEY,
            aws_secret_access_key=settings.MINIO_SECRET_KEY,
            region_name="us-east-1",
        )
    return _presign_client


async def init_storage() -> None:
    client = _get_client()
    try:
        client.head_bucket(Bucket=settings.MINIO_BUCKET_NAME)
        log.info("storage_bucket_exists", bucket=settings.MINIO_BUCKET_NAME)
    except ClientError as e:
        error_code = e.response["Error"]["Code"]
        if error_code == "404":
            client.create_bucket(Bucket=settings.MINIO_BUCKET_NAME)
            log.info("storage_bucket_created", bucket=settings.MINIO_BUCKET_NAME)
        else:
            log.error("storage_init_error", error=str(e))
            raise


def upload_file(file_obj: BinaryIO, object_name: str, content_type: str) -> str:
    client = _get_client()
    client.upload_fileobj(
        file_obj,
        settings.MINIO_BUCKET_NAME,
        object_name,
        ExtraArgs={"ContentType": content_type},
    )
    return object_name


def download_file(object_name: str) -> bytes:
    client = _get_client()
    buf = io.BytesIO()
    client.download_fileobj(settings.MINIO_BUCKET_NAME, object_name, buf)
    buf.seek(0)
    return buf.read()


def get_presigned_url(object_name: str, expires_in: int = 3600) -> str:
    client = _get_presign_client()
    return client.generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.MINIO_BUCKET_NAME, "Key": object_name},
        ExpiresIn=expires_in,
    )


def delete_file(object_name: str) -> None:
    client = _get_client()
    client.delete_object(Bucket=settings.MINIO_BUCKET_NAME, Key=object_name)
