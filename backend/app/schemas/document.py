import uuid
from datetime import datetime
from typing import Any
from pydantic import BaseModel, ConfigDict, Field
from app.models.document import DocumentStatus, FileType


class DocumentCreate(BaseModel):
    title: str


class DocumentUpdate(BaseModel):
    title: str | None = None
    summary: str | None = None


class DocumentPermissionCreate(BaseModel):
    user_id: uuid.UUID | None = None
    role: str | None = None
    permission: str  # read, write, admin


class DocumentPermissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    document_id: uuid.UUID
    user_id: uuid.UUID | None
    role: str | None
    permission: str
    created_at: datetime


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: uuid.UUID
    title: str
    filename: str
    file_size: int
    mime_type: str
    file_type: FileType
    owner_id: uuid.UUID
    status: DocumentStatus
    summary: str | None
    page_count: int | None
    metadata: dict[str, Any] | None = Field(None, validation_alias="doc_metadata")
    created_at: datetime
    updated_at: datetime


class DocumentDetailResponse(DocumentResponse):
    extracted_text: str | None


class DocumentListResponse(BaseModel):
    items: list[DocumentResponse]
    total: int
    page: int
    size: int
    pages: int


class SummarizeRequest(BaseModel):
    document_id: uuid.UUID
    prompt: str | None = None


class SummarizeResponse(BaseModel):
    document_id: uuid.UUID
    summary: str
