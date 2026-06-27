import io
import math
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_

from app.database import get_db
from app.core.deps import get_current_user, require_editor
from app.core.permissions import can_read_document, can_write_document, can_admin_document
from app.models.document import Document, DocumentPermission, DocumentStatus, FileType
from app.models.user import User, UserRole
from app.models.audit_log import AuditLog
from app.schemas.document import (
    DocumentResponse,
    DocumentDetailResponse,
    DocumentListResponse,
    DocumentUpdate,
    DocumentPermissionCreate,
    DocumentPermissionResponse,
    SummarizeRequest,
    SummarizeResponse,
)
from app.services.storage import upload_file, get_presigned_url, delete_file
from app.services.ai import summarize_document, answer_question
from app.tasks.document_tasks import process_document
from app.config import settings

router = APIRouter()

MIME_TO_FILE_TYPE = {
    "application/pdf": FileType.pdf,
    "image/jpeg": FileType.image,
    "image/png": FileType.image,
    "image/tiff": FileType.image,
    "image/bmp": FileType.image,
    "image/gif": FileType.image,
    "image/webp": FileType.image,
}


def _audit(db, user_id, action, resource_id, request, details=None):
    ip = request.client.host if request.client else None
    log = AuditLog(
        user_id=user_id,
        action=action,
        resource_type="document",
        resource_id=str(resource_id),
        ip_address=ip,
        user_agent=request.headers.get("user-agent"),
        details=details,
    )
    db.add(log)


@router.post("", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    request: Request,
    title: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    if file.content_type not in settings.ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"File type '{file.content_type}' is not supported",
        )

    file_bytes = await file.read()
    if len(file_bytes) > settings.max_file_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum size of {settings.MAX_FILE_SIZE_MB}MB",
        )

    doc_id = uuid.uuid4()
    storage_path = f"{current_user.id}/{doc_id}/{file.filename}"

    upload_file(io.BytesIO(file_bytes), storage_path, file.content_type)

    document = Document(
        id=doc_id,
        title=title,
        filename=file.filename,
        storage_path=storage_path,
        file_size=len(file_bytes),
        mime_type=file.content_type,
        file_type=MIME_TO_FILE_TYPE[file.content_type],
        owner_id=current_user.id,
        status=DocumentStatus.pending,
    )
    db.add(document)
    await db.flush()
    _audit(db, current_user.id, "upload", doc_id, request, {"filename": file.filename})
    await db.commit()
    await db.refresh(document)

    process_document.delay(str(doc_id))

    return document


@router.get("", response_model=DocumentListResponse)
async def list_documents(
    page: int = 1,
    size: int = 20,
    status_filter: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    size = min(size, 100)
    offset = (page - 1) * size

    if current_user.role == UserRole.admin:
        base_query = select(Document)
    else:
        base_query = select(Document).where(
            or_(
                Document.owner_id == current_user.id,
                Document.id.in_(
                    select(DocumentPermission.document_id).where(
                        or_(
                            DocumentPermission.user_id == current_user.id,
                            DocumentPermission.role == current_user.role.value,
                        )
                    )
                ),
            )
        )

    if status_filter:
        # Accept a single status or a comma-separated list (e.g. the "Pending"
        # tab sends "pending,processing"). Invalid values are ignored.
        statuses = []
        for raw in status_filter.split(","):
            try:
                statuses.append(DocumentStatus(raw.strip()))
            except ValueError:
                continue
        if statuses:
            base_query = base_query.where(Document.status.in_(statuses))

    count_result = await db.execute(select(func.count()).select_from(base_query.subquery()))
    total = count_result.scalar_one()

    result = await db.execute(
        base_query.order_by(Document.created_at.desc()).limit(size).offset(offset)
    )
    documents = result.scalars().all()

    return DocumentListResponse(
        items=documents,
        total=total,
        page=page,
        size=size,
        pages=math.ceil(total / size) if total else 0,
    )


@router.get("/{document_id}", response_model=DocumentDetailResponse)
async def get_document(
    document_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_or_404(document_id, db)
    if not await can_read_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    _audit(db, current_user.id, "view", document_id, request)
    await db.commit()
    return document


@router.get("/{document_id}/url")
async def get_document_url(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_or_404(document_id, db)
    if not await can_read_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    url = get_presigned_url(document.storage_path, expires_in=3600)
    return {"url": url, "expires_in": 3600}


@router.patch("/{document_id}", response_model=DocumentResponse)
async def update_document(
    document_id: uuid.UUID,
    payload: DocumentUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_or_404(document_id, db)
    if not await can_write_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    if payload.title is not None:
        document.title = payload.title
    if payload.summary is not None:
        document.summary = payload.summary

    _audit(db, current_user.id, "update", document_id, request)
    await db.commit()
    await db.refresh(document)
    return document


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_or_404(document_id, db)
    if not await can_admin_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    storage_path = document.storage_path
    _audit(db, current_user.id, "delete", document_id, request, {"filename": document.filename})
    await db.delete(document)
    await db.commit()

    try:
        delete_file(storage_path)
    except Exception:
        pass


@router.post("/{document_id}/summarize", response_model=SummarizeResponse)
async def summarize(
    document_id: uuid.UUID,
    payload: SummarizeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_or_404(document_id, db)
    if not await can_read_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if not document.extracted_text:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Document text not yet extracted")

    summary = summarize_document(document.extracted_text, payload.prompt)
    document.summary = summary
    await db.commit()

    return SummarizeResponse(document_id=document_id, summary=summary)


@router.post("/{document_id}/ask")
async def ask_question(
    document_id: uuid.UUID,
    question: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_or_404(document_id, db)
    if not await can_read_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    if not document.extracted_text:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Document text not yet extracted")

    answer = answer_question(document.extracted_text, question)
    return {"question": question, "answer": answer}


@router.post("/{document_id}/permissions", response_model=DocumentPermissionResponse)
async def add_permission(
    document_id: uuid.UUID,
    payload: DocumentPermissionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_or_404(document_id, db)
    if not await can_admin_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    if not payload.user_id and not payload.role:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Either user_id or role must be specified",
        )

    perm = DocumentPermission(
        document_id=document_id,
        user_id=payload.user_id,
        role=payload.role,
        permission=payload.permission,
    )
    db.add(perm)
    await db.commit()
    await db.refresh(perm)
    return perm


@router.get("/{document_id}/permissions", response_model=list[DocumentPermissionResponse])
async def list_permissions(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_or_404(document_id, db)
    if not await can_admin_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    result = await db.execute(
        select(DocumentPermission).where(DocumentPermission.document_id == document_id)
    )
    return result.scalars().all()


@router.delete("/{document_id}/permissions/{permission_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_permission(
    document_id: uuid.UUID,
    permission_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_or_404(document_id, db)
    if not await can_admin_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    result = await db.execute(
        select(DocumentPermission).where(
            and_(
                DocumentPermission.id == permission_id,
                DocumentPermission.document_id == document_id,
            )
        )
    )
    perm = result.scalar_one_or_none()
    if not perm:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Permission not found")

    await db.delete(perm)
    await db.commit()


async def _get_or_404(document_id: uuid.UUID, db: AsyncSession) -> Document:
    result = await db.execute(select(Document).where(Document.id == document_id))
    document = result.scalar_one_or_none()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return document
