import uuid
import structlog
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.tasks.celery_app import celery_app
from app.models.document import Document, DocumentStatus
from app.services.ocr import extract_text
from app.services.storage import download_file
from app.services.ai import generate_embedding, summarize_document

log = structlog.get_logger()

# Sync engine for Celery (no async support)
sync_engine = create_engine(settings.SYNC_DATABASE_URL, pool_pre_ping=True)
SyncSession = sessionmaker(bind=sync_engine, expire_on_commit=False)


@celery_app.task(
    bind=True,
    name="app.tasks.document_tasks.process_document",
    max_retries=3,
    default_retry_delay=30,
    queue="documents",
)
def process_document(self, document_id: str) -> dict:
    doc_uuid = uuid.UUID(document_id)
    log.info("process_document_start", document_id=document_id)

    with SyncSession() as db:
        document = db.get(Document, doc_uuid)
        if not document:
            log.error("process_document_not_found", document_id=document_id)
            return {"status": "error", "detail": "Document not found"}

        try:
            document.status = DocumentStatus.processing
            db.commit()

            file_bytes = download_file(document.storage_path)

            text, page_count = extract_text(file_bytes, document.mime_type)
            document.extracted_text = text
            document.page_count = page_count
            db.commit()

            if text.strip():
                embedding = generate_embedding(text)
                document.embedding = embedding

                summary = summarize_document(text)
                document.summary = summary
                db.commit()

            document.status = DocumentStatus.ready
            db.commit()

            log.info("process_document_complete", document_id=document_id, pages=page_count)
            return {"status": "ready", "document_id": document_id, "pages": page_count}

        except Exception as exc:
            log.error("process_document_failed", document_id=document_id, error=str(exc))
            document.status = DocumentStatus.failed
            document.doc_metadata = {**(document.doc_metadata or {}), "error": str(exc)}
            db.commit()
            raise self.retry(exc=exc)
