import io

import pdfplumber
import pytesseract
from PIL import Image, ImageFilter, ImageOps
import structlog

log = structlog.get_logger()

# OEM 1 = LSTM neural-net engine (more accurate than the legacy engine);
# PSM 3 = fully automatic page segmentation, good for general documents.
TESSERACT_CONFIG = "--oem 1 --psm 3"
# Upscale smaller scans so Tesseract has enough pixels per character.
_MIN_OCR_WIDTH = 1800


def _preprocess(img: Image.Image) -> Image.Image:
    """Clean up an image to improve OCR accuracy: grayscale, upscale small
    images, normalize contrast, and lightly sharpen."""
    # Flatten transparency onto white so dark backgrounds don't bleed in.
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        background = Image.new("RGBA", img.size, (255, 255, 255, 255))
        img = Image.alpha_composite(background, img).convert("RGB")

    img = ImageOps.exif_transpose(img)  # honor camera/scan rotation
    img = img.convert("L")  # grayscale

    if img.width < _MIN_OCR_WIDTH:
        scale = _MIN_OCR_WIDTH / img.width
        new_size = (int(img.width * scale), int(img.height * scale))
        img = img.resize(new_size, Image.LANCZOS)

    img = ImageOps.autocontrast(img)
    img = img.filter(ImageFilter.SHARPEN)
    return img


def _ocr(img: Image.Image) -> str:
    return pytesseract.image_to_string(_preprocess(img), config=TESSERACT_CONFIG)


def extract_text_from_pdf(file_bytes: bytes) -> tuple[str, int]:
    """Returns (extracted_text, page_count)."""
    text_parts = []
    page_count = 0

    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        page_count = len(pdf.pages)
        for page in pdf.pages:
            page_text = page.extract_text() or ""
            if page_text.strip():
                text_parts.append(page_text)
            else:
                # Fallback: render page as image and run OCR. 300 DPI gives
                # Tesseract noticeably more to work with than 200.
                try:
                    img = page.to_image(resolution=300).original
                    ocr_text = _ocr(img)
                    if ocr_text.strip():
                        text_parts.append(ocr_text)
                except Exception as e:
                    log.warning("ocr_page_failed", page=page.page_number, error=str(e))

    return "\n\n".join(text_parts), page_count


def extract_text_from_image(file_bytes: bytes) -> str:
    """Run Tesseract OCR on an image."""
    img = Image.open(io.BytesIO(file_bytes))
    return _ocr(img).strip()


def extract_text(file_bytes: bytes, mime_type: str) -> tuple[str, int]:
    """Dispatch to the correct extractor; returns (text, page_count)."""
    if mime_type == "application/pdf":
        return extract_text_from_pdf(file_bytes)

    if mime_type.startswith("image/"):
        text = extract_text_from_image(file_bytes)
        return text, 1

    raise ValueError(f"Unsupported mime type for OCR: {mime_type}")
