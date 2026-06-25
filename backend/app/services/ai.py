from typing import List
import structlog
from openai import OpenAI

from app.config import settings

log = structlog.get_logger()

_chat_client: OpenAI | None = None
_embedding_client: OpenAI | None = None


def _get_chat_client() -> OpenAI:
    global _chat_client
    if _chat_client is None:
        _chat_client = OpenAI(
            api_key=settings.CHAT_API_KEY or "none",
            base_url=settings.CHAT_BASE_URL,
        )
    return _chat_client


def _get_embedding_client() -> OpenAI:
    global _embedding_client
    if _embedding_client is None:
        _embedding_client = OpenAI(
            api_key=settings.EMBEDDING_API_KEY or "none",
            base_url=settings.EMBEDDING_BASE_URL,
        )
    return _embedding_client


def generate_embedding(text: str) -> List[float]:
    client = _get_embedding_client()
    # Truncate to keep within the embedding model's context window.
    truncated = text[:32000]
    response = client.embeddings.create(
        input=truncated,
        model=settings.EMBEDDING_MODEL,
        # Force the output size to match the DB column. gemini-embedding-001 is a
        # Matryoshka model that defaults to 3072 dims unless told otherwise.
        dimensions=settings.EMBEDDING_DIMENSIONS,
    )
    return response.data[0].embedding


def summarize_document(text: str, custom_prompt: str | None = None) -> str:
    client = _get_chat_client()
    system_prompt = (
        "You are a document analysis assistant. "
        "Summarize the following document concisely and accurately. "
        "Highlight key topics, findings, and important details."
    )
    user_prompt = custom_prompt or f"Please summarize this document:\n\n{text[:12000]}"

    response = client.chat.completions.create(
        model=settings.CHAT_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        max_tokens=1024,
        temperature=0.3,
    )
    return response.choices[0].message.content or ""


def answer_question(document_text: str, question: str) -> str:
    client = _get_chat_client()
    system_prompt = (
        "You are a document Q&A assistant. "
        "Answer the user's question based solely on the provided document. "
        "If the answer is not in the document, say so clearly."
    )
    user_prompt = (
        f"Document content:\n{document_text[:12000]}\n\n"
        f"Question: {question}"
    )
    response = client.chat.completions.create(
        model=settings.CHAT_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        max_tokens=1024,
        temperature=0.2,
    )
    return response.choices[0].message.content or ""
