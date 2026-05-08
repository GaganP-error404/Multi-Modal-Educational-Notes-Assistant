import shutil
import uuid
from pathlib import Path

from fastapi import APIRouter, File, Request, UploadFile

from app.config import get_settings
from app.models.schemas import TranscriptionResponse, UploadResponse
from app.services.document_processor import chunk_text, extract_candidate_concepts, extract_text_from_file

router = APIRouter(tags=["upload"])
settings = get_settings()


@router.post("/upload", response_model=UploadResponse)
async def upload_file(request: Request, file: UploadFile = File(...)):
    document_id = str(uuid.uuid4())
    safe_name = Path(file.filename or "uploaded_file").name
    target_path = settings.upload_dir / f"{document_id}_{safe_name}"
    with target_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    extracted = extract_text_from_file(target_path)
    chunks = chunk_text(extracted["text"])
    ids = [f"{document_id}:{index}" for index in range(len(chunks))]
    embeddings = request.app.state.embedding_service.embed(chunks)
    metadatas = [
        {
            "document_id": document_id,
            "filename": safe_name,
            "chunk_index": index,
            "modality": extracted["modality"],
        }
        for index in range(len(chunks))
    ]
    request.app.state.vector_store.add_chunks(ids, chunks, embeddings, metadatas)

    concepts = extract_candidate_concepts(extracted["text"])
    request.app.state.graph_store.add_document(document_id, safe_name, extracted["modality"], concepts)
    request.app.state.documents[document_id] = {
        "document_id": document_id,
        "filename": safe_name,
        "modality": extracted["modality"],
        "chunks": len(chunks),
        "concepts": concepts,
        "path": str(target_path),
    }

    return UploadResponse(
        document_id=document_id,
        filename=safe_name,
        modality=extracted["modality"],
        chunks_indexed=len(chunks),
        message="File processed, embedded, indexed, and linked into the graph.",
    )


@router.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe_audio(request: Request, file: UploadFile = File(...)):
    safe_name = Path(file.filename or "voice_input").name
    target_path = settings.upload_dir / f"transcription_{uuid.uuid4()}_{safe_name}"
    with target_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    extracted = extract_text_from_file(target_path)
    return TranscriptionResponse(transcription=extracted["text"])
