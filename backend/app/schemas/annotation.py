import uuid
from datetime import datetime
from typing import Any
from pydantic import BaseModel, ConfigDict, field_validator
from app.models.annotation import AnnotationType


class AnnotationCreate(BaseModel):
    page_number: int
    annotation_type: AnnotationType
    content: str | None = None
    color: str = "#FFEB3B"
    position: dict[str, Any]

    @field_validator("page_number")
    @classmethod
    def validate_page(cls, v: int) -> int:
        if v < 1:
            raise ValueError("Page number must be >= 1")
        return v

    @field_validator("color")
    @classmethod
    def validate_color(cls, v: str) -> str:
        if not v.startswith("#") or len(v) not in (4, 7):
            raise ValueError("Color must be a valid hex color")
        return v


class AnnotationUpdate(BaseModel):
    content: str | None = None
    color: str | None = None
    position: dict[str, Any] | None = None


class AnnotationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    document_id: uuid.UUID
    user_id: uuid.UUID
    page_number: int
    annotation_type: AnnotationType
    content: str | None
    color: str
    position: dict[str, Any]
    created_at: datetime
    updated_at: datetime
