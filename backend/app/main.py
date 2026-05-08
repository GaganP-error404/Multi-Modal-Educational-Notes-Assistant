from typing import Dict

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes import documents, graph, query, upload
from app.services.embeddings import EmbeddingService
from app.services.graph_store import GraphStore
from app.services.llm_service import LLMService
from app.services.vector_store import VectorStore

settings = get_settings()

app = FastAPI(title=settings.app_name, version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.state.documents: Dict[str, Dict] = {}
app.state.embedding_service = EmbeddingService()
app.state.vector_store = VectorStore(settings.chroma_host, settings.chroma_port)
app.state.graph_store = GraphStore(settings.neo4j_uri, settings.neo4j_username, settings.neo4j_password)
app.state.llm_service = LLMService(settings.llm_provider, settings.openai_api_key)

app.include_router(upload.router)
app.include_router(query.router)
app.include_router(documents.router)
app.include_router(graph.router)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "app": settings.app_name,
        "vector_store": app.state.vector_store.mode,
        "graph_store": app.state.graph_store.mode,
        "llm_provider": app.state.llm_service.mode,
        "ocr": "pytesseract-or-fallback",
        "transcription": "faster-whisper-or-fallback",
    }
