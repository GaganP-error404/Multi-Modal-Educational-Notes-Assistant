from pathlib import Path


def extract_text_from_image(path: Path) -> str:
    try:
        import pytesseract
        from PIL import Image

        text = pytesseract.image_to_string(Image.open(path)).strip()
        if text:
            return text
        return f"[OCR fallback] No readable text detected in image {path.name}."
    except Exception as exc:
        return (
            f"[OCR fallback] Image {path.name} was uploaded successfully, but OCR is not "
            f"available in this environment. Install Tesseract for real OCR. Details: {exc}"
        )
