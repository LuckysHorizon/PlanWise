import io
import base64
from typing import Optional
from PIL import Image
import pdfplumber


async def extract_text_from_image(file_bytes: bytes) -> str:
    """Extract text from image using pytesseract (if available) or return raw."""
    try:
        import pytesseract
        image = Image.open(io.BytesIO(file_bytes))
        text = pytesseract.image_to_string(image)
        return text.strip()
    except ImportError:
        # Tesseract not installed — return placeholder
        return "OCR not available: please install Tesseract"
    except Exception as e:
        return f"Image OCR error: {str(e)}"


async def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF using pdfplumber."""
    try:
        text_parts = []
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    text_parts.append(text)
        return "\n".join(text_parts).strip()
    except Exception as e:
        return f"PDF extraction error: {str(e)}"


async def extract_text(file_bytes: bytes, content_type: str) -> str:
    """Route to appropriate extractor based on content type."""
    if content_type in ("image/jpeg", "image/jpg", "image/png", "image/webp"):
        return await extract_text_from_image(file_bytes)
    elif content_type == "application/pdf":
        return await extract_text_from_pdf(file_bytes)
    else:
        try:
            return file_bytes.decode("utf-8")
        except Exception:
            return ""
