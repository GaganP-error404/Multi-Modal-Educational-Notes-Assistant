import re
from pathlib import Path
from typing import Dict, List


TEXT_EXTENSIONS = {".txt", ".md", ".markdown"}
PDF_EXTENSIONS = {".pdf"}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".bmp", ".tiff", ".webp"}
AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac"}


def detect_modality(filename: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext in TEXT_EXTENSIONS or ext in PDF_EXTENSIONS:
        return "text"
    if ext in IMAGE_EXTENSIONS:
        return "image"
    if ext in AUDIO_EXTENSIONS:
        return "audio"
    return "unknown"


def extract_text_from_pdf(path: Path) -> str:
    try:
        from pypdf import PdfReader

        reader = PdfReader(str(path))
        return "\n".join(page.extract_text() or "" for page in reader.pages).strip()
    except Exception as exc:
        return f"[PDF extraction fallback] Could not parse {path.name}: {exc}"


def extract_text_from_file(path: Path) -> Dict[str, str]:
    ext = path.suffix.lower()
    if ext in TEXT_EXTENSIONS:
        return {"text": path.read_text(encoding="utf-8", errors="ignore"), "modality": "text"}
    if ext in PDF_EXTENSIONS:
        return {"text": extract_text_from_pdf(path), "modality": "text"}
    if ext in IMAGE_EXTENSIONS:
        from app.services.image_processor import extract_text_from_image

        return {"text": extract_text_from_image(path), "modality": "image"}
    if ext in AUDIO_EXTENSIONS:
        from app.services.audio_processor import transcribe_audio

        return {"text": transcribe_audio(path), "modality": "audio"}
    return {
        "text": f"Unsupported file type for {path.name}. Add txt, md, pdf, image, or audio files.",
        "modality": "unknown",
    }


def chunk_text(text: str, chunk_size: int = 900, overlap: int = 160) -> List[str]:
    cleaned = re.sub(r"\s+", " ", text).strip()
    if not cleaned:
        return ["No extractable text was found in this file."]

    chunks: List[str] = []
    start = 0
    while start < len(cleaned):
        end = min(start + chunk_size, len(cleaned))
        if end < len(cleaned):
            split_at = cleaned.rfind(". ", start, end)
            if split_at > start + int(chunk_size * 0.45):
                end = split_at + 1
        chunks.append(cleaned[start:end].strip())
        if end >= len(cleaned):
            break
        start = max(0, end - overlap)
    return chunks


def extract_candidate_concepts(text: str, limit: int = 12) -> List[str]:
    stopwords = {
        "about",
        "after",
        "again",
        "also",
        "because",
        "between",
        "could",
        "every",
        "from",
        "have",
        "into",
        "more",
        "most",
        "only",
        "other",
        "should",
        "their",
        "there",
        "these",
        "this",
        "through",
        "using",
        "with",
        "which",
        "will",
        "would",
    }
    phrases = re.findall(r"\b[A-Z][A-Za-z0-9\-]*(?:\s+[A-Z][A-Za-z0-9\-]*){1,3}\b", text)
    phrase_counts: Dict[str, int] = {}
    for phrase in phrases:
        normalized_phrase = re.sub(r"\s+", " ", phrase.strip())
        words_in_phrase = [word.lower() for word in normalized_phrase.split()]
        if any(word in stopwords for word in words_in_phrase):
            continue
        phrase_counts[normalized_phrase] = phrase_counts.get(normalized_phrase, 0) + 2

    words = re.findall(r"\b[A-Za-z][A-Za-z\-]{3,}\b", text)
    counts: Dict[str, int] = {}
    for word in words:
        normalized = word.strip("-").lower()
        if normalized in stopwords:
            continue
        counts[normalized] = counts.get(normalized, 0) + 1

    combined = {phrase: score for phrase, score in phrase_counts.items()}
    combined.update({word.title(): score for word, score in counts.items()})
    ranked = sorted(combined.items(), key=lambda item: (-item[1], item[0].lower()))
    concepts: List[str] = []
    seen = set()
    for concept, _count in ranked:
        normalized = concept.lower()
        if normalized in seen:
            continue
        seen.add(normalized)
        concepts.append(concept)
        if len(concepts) == limit:
            break
    return concepts
