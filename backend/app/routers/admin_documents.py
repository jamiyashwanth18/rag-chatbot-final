"""Admin management of a document's metadata and role/team tags.

PATCH /admin/documents/{id} replaces a document's role/team tags (and optionally its
display name). Saved tags control retrieval access: an untagged document is never
retrievable by a non-admin user, and a tag change takes effect on the user's very next
question, with no re-login needed (AC-014, AC-015, AC-016). POST /admin/documents/{id}/retry
re-enqueues ingestion for a document whose processing failed, so it leaves the "failed"
status and resumes background processing (AC-021). Admin-only.
"""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.errors import ADMIN_ACCESS_REQUIRED, DOCUMENT_NOT_FOUND, INVALID_ROLE_TEAM
from app.models import Document, User
from app.routers.admin_users import admin_user
from app.schemas import DocumentDeleteResponse, DocumentRead, DocumentUpdateRequest
from app.services import (
    document_role_team_names,
    remove_document,
    retry_ingestion,
    set_document_role_teams,
)

router = APIRouter(prefix="/admin/documents", tags=["Admin Documents"])


def _read(document: Document) -> DocumentRead:
    return DocumentRead(
        id=document.id,
        name=document.name,
        uploaded_at=document.uploaded_at,
        status=document.status,
        role_teams=document_role_team_names(document),
    )


@router.patch(
    "/{id}",
    responses={
        400: INVALID_ROLE_TEAM.openapi(),
        403: ADMIN_ACCESS_REQUIRED.openapi(),
        404: DOCUMENT_NOT_FOUND.openapi(),
    },
)
def update_document(
    id: str,
    body: DocumentUpdateRequest,
    admin: Annotated[User, Depends(admin_user)],
    session: Annotated[Session, Depends(get_db)],
) -> DocumentRead:
    """Saves `body`'s changes to the document named by `id` (AC-014, AC-016).

    `role_teams`, when given, replaces the document's tags outright: an unknown name
    rejects the whole update with `INVALID_ROLE_TEAM`, leaving the previous tags in
    force. `name`, when given, replaces the document's display name. Omitting either
    field leaves it as it is.
    """
    document = session.get(Document, id)
    if document is None:
        raise DOCUMENT_NOT_FOUND.as_exception()
    if body.name is not None:
        document.name = body.name
    if body.role_teams is not None:
        set_document_role_teams(session, document, body.role_teams)
    session.commit()
    session.refresh(document)
    return _read(document)


@router.delete(
    "/{id}",
    responses={
        403: ADMIN_ACCESS_REQUIRED.openapi(),
        404: DOCUMENT_NOT_FOUND.openapi(),
    },
)
def delete_document(
    id: str,
    admin: Annotated[User, Depends(admin_user)],
    session: Annotated[Session, Depends(get_db)],
) -> DocumentDeleteResponse:
    """Deletes the document named by `id` and its indexed chunks (AC-017).

    Once deleted, the document no longer appears in GET /admin/documents and its
    content no longer grounds or is cited in any answer. Raises `DOCUMENT_NOT_FOUND`
    when `id` names no document.
    """
    remove_document(session, id)
    return DocumentDeleteResponse()


@router.post(
    "/{id}/retry",
    responses={
        403: ADMIN_ACCESS_REQUIRED.openapi(),
        404: DOCUMENT_NOT_FOUND.openapi(),
    },
)
def retry_document(
    id: str,
    admin: Annotated[User, Depends(admin_user)],
    session: Annotated[Session, Depends(get_db)],
) -> DocumentRead:
    """Re-enqueues ingestion for the document named by `id` (AC-021).

    Moves it back to "queued" and starts processing it again in the background, so it
    leaves a "failed" status without any manual step forcing a new one. Raises
    `DOCUMENT_NOT_FOUND` when `id` names no document.
    """
    document = retry_ingestion(session, id)
    return _read(document)
