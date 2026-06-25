from fastapi import APIRouter
from app.api.v1.endpoints import auth, documents, search, annotations, admin

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(documents.router, prefix="/documents", tags=["documents"])
api_router.include_router(search.router, prefix="/search", tags=["search"])
api_router.include_router(annotations.router, prefix="/annotations", tags=["annotations"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])
