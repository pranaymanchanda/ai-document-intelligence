import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.database import get_db
from app.core.deps import get_current_user
from app.core.permissions import can_read_document, can_write_document
from app.models.annotation import Annotation
from app.models.document import Document
from app.models.user import User
from app.schemas.annotation import AnnotationCreate, AnnotationUpdate, AnnotationResponse

router = APIRouter()


@router.post("/documents/{document_id}/annotations", response_model=AnnotationResponse, status_code=status.HTTP_201_CREATED)
async def create_annotation(
    document_id: uuid.UUID,
    payload: AnnotationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_document_or_404(document_id, db)
    if not await can_write_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    annotation = Annotation(
        document_id=document_id,
        user_id=current_user.id,
        page_number=payload.page_number,
        annotation_type=payload.annotation_type,
        content=payload.content,
        color=payload.color,
        position=payload.position,
    )
    db.add(annotation)
    await db.commit()
    await db.refresh(annotation)
    return annotation


@router.get("/documents/{document_id}/annotations", response_model=list[AnnotationResponse])
async def list_annotations(
    document_id: uuid.UUID,
    page_number: int | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    document = await _get_document_or_404(document_id, db)
    if not await can_read_document(document, current_user, db):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    query = select(Annotation).where(Annotation.document_id == document_id)
    if page_number is not None:
        query = query.where(Annotation.page_number == page_number)
    query = query.order_by(Annotation.created_at.asc())

    result = await db.execute(query)
    return result.scalars().all()


@router.patch("/annotations/{annotation_id}", response_model=AnnotationResponse)
async def update_annotation(
    annotation_id: uuid.UUID,
    payload: AnnotationUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    annotation = await _get_annotation_or_404(annotation_id, db)
    if annotation.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot edit another user's annotation")

    if payload.content is not None:
        annotation.content = payload.content
    if payload.color is not None:
        annotation.color = payload.color
    if payload.position is not None:
        annotation.position = payload.position

    await db.commit()
    await db.refresh(annotation)
    return annotation


@router.delete("/annotations/{annotation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_annotation(
    annotation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    annotation = await _get_annotation_or_404(annotation_id, db)

    result = await db.execute(select(Document).where(Document.id == annotation.document_id))
    document = result.scalar_one_or_none()

    can_delete = (
        annotation.user_id == current_user.id
        or (document and await can_write_document(document, current_user, db))
    )
    if not can_delete:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    await db.delete(annotation)
    await db.commit()


async def _get_document_or_404(document_id: uuid.UUID, db: AsyncSession) -> Document:
    result = await db.execute(select(Document).where(Document.id == document_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return doc


async def _get_annotation_or_404(annotation_id: uuid.UUID, db: AsyncSession) -> Annotation:
    result = await db.execute(select(Annotation).where(Annotation.id == annotation_id))
    ann = result.scalar_one_or_none()
    if not ann:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Annotation not found")
    return ann
