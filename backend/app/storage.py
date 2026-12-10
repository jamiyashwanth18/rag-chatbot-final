"""Encrypted storage for the original bytes of an uploaded document (NFR-007).

Keeps the original file somewhere other than the application database, encrypted at
rest: Amazon S3 in a deployment (AC-011), addressed by the document's id. Set
DOCUMENTS_S3_BUCKET (and let boto3 find AWS credentials the usual way: environment,
an instance role, ...) and every upload lands there, server-side encrypted. Without a
bucket configured -- a fresh clone, or a test run -- the same bytes are written,
still encrypted, to local disk under DOCUMENTS_STORAGE_DIR, so nothing else has to
change to run locally. Either way, the rest of the app calls only `store_document`.
"""

import os
from pathlib import Path

from cryptography.fernet import Fernet

SUPPORTED_EXTENSIONS = {".pdf", ".doc", ".docx", ".txt"}

_DEFAULT_STORAGE_DIR = "./document_storage"

# A deployment always sets DOCUMENTS_ENCRYPTION_KEY; without it (local runs, tests) a
# random key is made per process, the same way app.auth makes a random JWT secret: fine
# anywhere except a deployed app, which never lacks the setting.
_FALLBACK_KEY = Fernet.generate_key()


def is_supported_file(filename: str) -> bool:
    """Whether `filename`'s extension is one this chatbot can ingest (AC-011, AC-012)."""
    return Path(filename or "").suffix.lower() in SUPPORTED_EXTENSIONS


def _fernet() -> Fernet:
    key = os.getenv("DOCUMENTS_ENCRYPTION_KEY", "").strip()
    return Fernet(key.encode() if key else _FALLBACK_KEY)


def _bucket() -> str:
    return os.getenv("DOCUMENTS_S3_BUCKET", "").strip()


def _storage_dir() -> Path:
    path = Path(os.getenv("DOCUMENTS_STORAGE_DIR", _DEFAULT_STORAGE_DIR))
    path.mkdir(parents=True, exist_ok=True)
    return path


def store_document(key: str, content: bytes) -> None:
    """Writes `content` (the original file bytes), encrypted, addressed by `key` (the
    document's id). Goes to S3 when DOCUMENTS_S3_BUCKET is set, else to local disk.
    """
    encrypted = _fernet().encrypt(content)
    bucket = _bucket()
    if bucket:
        import boto3

        client = boto3.client("s3", endpoint_url=os.getenv("S3_ENDPOINT_URL") or None)
        client.put_object(Bucket=bucket, Key=key, Body=encrypted, ServerSideEncryption="AES256")
        return
    (_storage_dir() / key).write_bytes(encrypted)


def retrieve_document(key: str) -> bytes:
    """The original file bytes `store_document(key, ...)` wrote, decrypted.

    Background ingestion (app/ingestion.py) reads the file back by its document id to
    parse it, both on first processing and on a retry (AC-019, AC-021): the queue only
    ever carries the id, never the bytes, so this is how a worker gets at them again.
    """
    bucket = _bucket()
    if bucket:
        import boto3

        client = boto3.client("s3", endpoint_url=os.getenv("S3_ENDPOINT_URL") or None)
        body = client.get_object(Bucket=bucket, Key=key)["Body"].read()
    else:
        body = (_storage_dir() / key).read_bytes()
    return _fernet().decrypt(body)
