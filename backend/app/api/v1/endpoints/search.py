from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.document import DocumentResponse
from app.services.search import full_text_search, semantic_search

router = APIRouter()


@router.get("/full-text")
async def text_search(
    q: str = Query(..., min_length=2, description="Search query"),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if len(q.strip()) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Query must be at least 2 characters",
        )

    offset = (page - 1) * size
    documents, total = await full_text_search(q, current_user, db, limit=size, offset=offset)

    return {
        "query": q,
        "items": [DocumentResponse.model_validate(d) for d in documents],
        "total": total,
        "page": page,
        "size": size,
    }


@router.get("/semantic")
async def semantic(
    q: str = Query(..., min_length=3, description="Natural language query"),
    limit: int = Query(10, ge=1, le=50),
    threshold: float = Query(0.3, ge=0.0, le=1.0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    results = await semantic_search(q, current_user, db, limit=limit, threshold=threshold)

    return {
        "query": q,
        "items": [
            {**DocumentResponse.model_validate(doc).model_dump(), "similarity": round(score, 4)}
            for doc, score in results
        ],
    }
