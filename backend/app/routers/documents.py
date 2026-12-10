"""Document upload and the admin document listing.

POST /documents validates the uploaded file's type, stores the original encrypted in
S3 (separate from the application database, NFR-007), creates a queued document record
tagged to the given role/teams, and enqueues it for background ingestion so the request
returns immediately rather than waiting for chunking and indexing (NFR-008, AC-011,
AC-012). GET /admin/documents lists every document with its name, upload date and
current processing status for the document management screen (AC-013). Both endpoints
are admin-only.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.errors import ADMIN_ACCESS_REQUIRED, UNSUPPORTED_FILE_TYPE
from app.models import Document, User
from app.routers.admin_users import admin_user
from app.schemas import DocumentListResponse, DocumentRead
from app.services import create_document, document_role_team_names

router = APIRouter(tags=["Documents"])


def _read(document: Document) -> DocumentRead:
    return DocumentRead(
        id=document.id,
        name=document.name,
        uploaded_at=document.uploaded_at,
        status=document.status,
        role_teams=document_role_team_names(document),
    )


@router.post(
    "/documents",
    responses={
        400: UNSUPPORTED_FILE_TYPE.openapi(),
        403: ADMIN_ACCESS_REQUIRED.openapi(),
    },
)
async def upload_document(
    admin: Annotated[User, Depends(admin_user)],
    session: Annotated[Session, Depends(get_db)],
    file: Annotated[UploadFile, File()],
    role_teams: Annotated[list[str], Form(default_factory=list)],
) -> DocumentRead:
    """Accepts a PDF, Word or plain-text file for an administrator (AC-011), rejecting
    anything else with the supported formats named (AC-012). Storage is encrypted and
    ingestion is queued in the background (NFR-007, NFR-008), both before this returns.
    """
    content = await file.read()
    document = create_document(
        session, name=file.filename or "", content=content, role_teams=role_teams
    )
    return _read(document)


@router.get("/admin/documents", responses={403: ADMIN_ACCESS_REQUIRED.openapi()})
def list_documents(
    admin: Annotated[User, Depends(admin_user)],
    session: Annotated[Session, Depends(get_db)],
) -> DocumentListResponse:
    """Every document with its name, upload date and processing status (AC-013)."""
    documents = session.scalars(select(Document).order_by(Document.uploaded_at.desc())).all()
    return DocumentListResponse(documents=[_read(document) for document in documents])
