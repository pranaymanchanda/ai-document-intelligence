import uuid
from typing import List

from sqlalchemy import select, func, text, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.document import Document, DocumentPermission, DocumentStatus
from app.models.user import User, UserRole
from app.services.ai import generate_embedding


async def full_text_search(
    query: str,
    user: User,
    db: AsyncSession,
    limit: int = 20,
    offset: int = 0,
) -> tuple[List[Document], int]:
    tsquery = func.plainto_tsquery("english", query)
    rank = func.ts_rank(Document.text_vector, tsquery)

    base_filter = _access_filter(user)
    search_filter = and_(
        base_filter,
        Document.status == DocumentStatus.ready,
        Document.text_vector.op("@@")(tsquery),
    )

    count_result = await db.execute(
        select(func.count()).select_from(Document).where(search_filter)
    )
    total = count_result.scalar_one()

    result = await db.execute(
        select(Document)
        .where(search_filter)
        .order_by(rank.desc())
        .limit(limit)
        .offset(offset)
    )
    documents = result.scalars().all()
    return list(documents), total


async def semantic_search(
    query: str,
    user: User,
    db: AsyncSession,
    limit: int = 20,
    threshold: float = 0.3,
) -> List[tuple[Document, float]]:
    query_embedding = generate_embedding(query)

    base_filter = _access_filter(user)
    search_filter = and_(
        base_filter,
        Document.status == DocumentStatus.ready,
        Document.embedding.isnot(None),
    )

    similarity = (1 - Document.embedding.cosine_distance(query_embedding)).label("similarity")

    result = await db.execute(
        select(Document, similarity)
        .where(search_filter)
        .order_by(similarity.desc())
        .limit(limit)
    )
    rows = result.all()
    return [(row[0], float(row[1])) for row in rows if float(row[1]) >= threshold]


def _access_filter(user: User):
    if user.role == UserRole.admin:
        return text("true")

    return or_(
        Document.owner_id == user.id,
        Document.id.in_(
            select(DocumentPermission.document_id).where(
                or_(
                    DocumentPermission.user_id == user.id,
                    DocumentPermission.role == user.role.value,
                )
            )
        ),
    )
