from typing import Any, Dict, List, Optional

from pydantic import BaseModel


class SourceChunk(BaseModel):
    document_id: str
    filename: str
    chunk_id: str
    text: str
    score: float
    modality: str


class UploadResponse(BaseModel):
    document_id: str
    filename: str
    modality: str
    chunks_indexed: int
    message: str


class TranscriptionResponse(BaseModel):
    transcription: str


class QueryRequest(BaseModel):
    question: str
    top_k: int = 5


class QueryResponse(BaseModel):
    answer: str
    sources: List[SourceChunk]
    graph_context: List[Dict[str, Any]]
    provider: str


class DocumentRecord(BaseModel):
    document_id: str
    filename: str
    modality: str
    chunks: int


class GraphResponse(BaseModel):
    nodes: List[Dict[str, Any]]
    edges: List[Dict[str, Any]]
    fallback: bool


class HealthResponse(BaseModel):
    status: str
    app: str
    vector_store: str
    graph_store: str
    llm_provider: str
    ocr: str
    transcription: str
