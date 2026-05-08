from fastapi import APIRouter, Request

from app.models.schemas import GraphResponse

router = APIRouter(tags=["graph"])


@router.get("/graph", response_model=GraphResponse)
async def get_graph(request: Request):
    return request.app.state.graph_store.get_graph()
