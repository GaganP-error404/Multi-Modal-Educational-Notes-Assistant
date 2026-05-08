from fastapi import APIRouter, Request

router = APIRouter(tags=["documents"])


@router.get("/documents")
async def list_documents(request: Request):
    return list(request.app.state.documents.values())
