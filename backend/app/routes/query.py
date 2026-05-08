from fastapi import APIRouter, Request

from app.models.schemas import QueryRequest, QueryResponse, SourceChunk

router = APIRouter(tags=["query"])


@router.post("/query", response_model=QueryResponse)
async def query_notes(request: Request, payload: QueryRequest):
    embedding = request.app.state.embedding_service.embed([payload.question])[0]
    retrieved = request.app.state.vector_store.search(embedding, payload.top_k, payload.question)
    graph_context = request.app.state.graph_store.related_concepts(payload.question)
    answer = request.app.state.llm_service.answer(payload.question, retrieved, graph_context)
    sources = [
        SourceChunk(
            document_id=item["metadata"]["document_id"],
            filename=item["metadata"]["filename"],
            chunk_id=item["id"],
            text=item["text"],
            score=float(item["score"]),
            modality=item["metadata"].get("modality", "text"),
        )
        for item in retrieved
    ]
    return QueryResponse(
        answer=answer,
        sources=sources,
        graph_context=graph_context,
        provider=request.app.state.llm_service.mode,
    )
