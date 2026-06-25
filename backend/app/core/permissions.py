import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, and_

from app.models.document import Document, DocumentPermission
from app.models.user import User, UserRole


async def can_read_document(
    document: Document,
    user: User,
    db: AsyncSession,
) -> bool:
    if user.role == UserRole.admin:
        return True
    if document.owner_id == user.id:
        return True
    return await _has_permission(document.id, user, "read", db)


async def can_write_document(
    document: Document,
    user: User,
    db: AsyncSession,
) -> bool:
    if user.role == UserRole.admin:
        return True
    if document.owner_id == user.id:
        return True
    return await _has_permission(document.id, user, "write", db)


async def can_admin_document(
    document: Document,
    user: User,
    db: AsyncSession,
) -> bool:
    if user.role == UserRole.admin:
        return True
    if document.owner_id == user.id:
        return True
    return await _has_permission(document.id, user, "admin", db)


async def _has_permission(
    document_id: uuid.UUID,
    user: User,
    required_permission: str,
    db: AsyncSession,
) -> bool:
    permission_hierarchy = {"read": 1, "write": 2, "admin": 3}
    required_level = permission_hierarchy.get(required_permission, 0)

    result = await db.execute(
        select(DocumentPermission).where(
            and_(
                DocumentPermission.document_id == document_id,
                or_(
                    DocumentPermission.user_id == user.id,
                    DocumentPermission.role == user.role.value,
                ),
            )
        )
    )
    permissions = result.scalars().all()

    for perm in permissions:
        granted_level = permission_hierarchy.get(perm.permission, 0)
        if granted_level >= required_level:
            return True

    return False
