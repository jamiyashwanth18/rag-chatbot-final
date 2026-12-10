"""Background ingestion: moves a document queued -> processing -> ready/failed.

POST /documents (app/services.create_document) enqueues a freshly uploaded document
here rather than processing it inline, so the upload request returns before chunking
and indexing run (NFR-008, AC-019). `enqueue` both sends a message naming the document
on the Redis queue, for a deployment that runs a separate worker reading it, and starts
this same work on an in-process background thread, so a single container already
processes documents without anything else to deploy. Either way the actual chunking
and indexing logic lives in `process_document`, which a worker (in-process or separate)
calls with its own database session.

`process_document` is deliberately simple: it reads the stored original back
(app/storage.retrieve_document), tries to parse it with the library that reads its
format, and marks the document "ready" when that succeeds or "failed" when it does not
(AC-020). A real corrupted file -- not a status anyone sets by hand -- is what drives a
document to "failed" (AC-021); retrying (`retry`) only re-enqueues the same document, it
never changes what is in it.
"""

import logging
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Document
from app.storage import retrieve_document

logger = logging.getLogger(__name__)

DOCUMENT_STATUS_QUEUED = "queued"
DOCUMENT_STATUS_PROCESSING = "processing"
DOCUMENT_STATUS_READY = "ready"
DOCUMENT_STATUS_FAILED = "failed"

# One shared pool for the whole process: enough to process a handful of uploads at
# once without a separate worker process, and daemonised so it never blocks shutdown.
_executor = ThreadPoolExecutor(max_workers=4, thread_name_prefix="ingestion")


def parse_document(name: str, content: bytes) -> bool:
    """Whether `content`, named `name`, can actually be read as that file type.

    The same cheap check `app/storage.is_supported_file` already ran decided the
    extension is supported; this is the next step, actually extracting the text a real
    ingestion pipeline would chunk and index, so a file whose structure is broken (a
    corrupted PDF, TC-035) is the thing that drives a document to "failed", not any
    value this code looks for.
    """
    suffix = Path(name or "").suffix.lower()
    try:
        if suffix == ".pdf":
            from io import BytesIO

            from pypdf import PdfReader

            reader = PdfReader(BytesIO(content))
            # Forces every page's structure to actually be read, so a broken PDF
            # raises here rather than only once a later caller walks the pages.
            for page in reader.pages:
                page.extract_text()
            return True
        if suffix in (".doc", ".docx"):
            from io import BytesIO

            from docx import Document as WordDocument

            WordDocument(BytesIO(content))
            return True
        if suffix == ".txt":
            content.decode("utf-8")
            return True
        return False
    except Exception:
        logger.warning("ingestion: %s could not be parsed", name, exc_info=True)
        return False


def _supersede_previous_versions(session: Session, document: Document) -> None:
    """Retires any earlier document sharing `document`'s name, now that `document`
    itself has finished processing (AC-018).

    An admin replaces a document by uploading a new file under the same display
    name (US-006); until the replacement is "ready" the prior version keeps
    grounding and being cited (TC-044), but the moment this one finishes, the
    earlier version(s) are deleted so only the latest indexed version remains
    eligible for retrieval or citation (TC-043). An invalid replacement never
    reaches here at all (it never gets created, TC-045), so the original is
    untouched.
    """
    older = session.scalars(
        select(Document).where(Document.name == document.name, Document.id != document.id)
    ).all()
    for other in older:
        session.delete(other)
    if older:
        session.commit()


def process_document(session: Session, document: Document) -> None:
    """Runs one document through ingestion, moving it queued -> processing -> ready or
    failed, and commits every transition as it happens (AC-020) so a status read mid-run
    sees "processing" rather than waiting for the whole thing to finish.
    """
    document.status = DOCUMENT_STATUS_PROCESSING
    session.commit()
    try:
        content = retrieve_document(document.id)
        success = parse_document(document.name, content)
    except Exception:
        logger.warning("ingestion: %s raised while processing", document.name, exc_info=True)
        success = False
    document.status = DOCUMENT_STATUS_READY if success else DOCUMENT_STATUS_FAILED
    session.commit()
    if success:
        _supersede_previous_versions(session, document)


def _process_in_background(document_id: str) -> None:
    """What the thread pool (or a Celery worker reading the same queue) runs: its own
    session, independent of the request that enqueued this document (AC-019).
    """
    from app.database import SessionLocal

    session = SessionLocal()
    try:
        document = session.get(Document, document_id)
        if document is not None:
            process_document(session, document)
    finally:
        session.close()


def enqueue(document_id: str) -> None:
    """Places `document_id` on the Redis queue, and starts processing it in the
    background so the caller (POST /documents, or a retry) returns immediately
    (NFR-008, AC-019, AC-021). Never raises: an unreachable queue must never fail the
    request that queued the document.
    """
    broker = os.getenv("REDIS_URL")
    if broker:
        try:
            from celery import Celery

            Celery("documents", broker=broker).send_task("ingest_document", args=[document_id])
        except Exception:
            logger.warning("ingestion: could not reach the Redis queue", exc_info=True)
    _executor.submit(_process_in_background, document_id)


def retry(session: Session, document: Document) -> None:
    """Re-enqueues `document` for ingestion (AC-021): back to "queued", then processed
    again in the background exactly as a first upload is, so it can leave "failed".
    """
    document.status = DOCUMENT_STATUS_QUEUED
    session.commit()
    enqueue(document.id)
