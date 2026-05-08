# Multi-Modal Educational Notes Assistant - Clear Explanations Edition

## Project Overview

This is a full-stack Graph RAG study assistant for uploaded notes, PDFs, screenshots/slides, and lecture audio. It extracts text, chunks it, retrieves relevant material, builds a concept graph, and answers student questions with citations.

This edition improves answer clarity, graph readability, and UI polish. When OpenAI is not configured, the fallback tutor now gives a direct answer, key details, concept connections, and a final takeaway instead of only summarizing one chunk.

## What Improved

- Hybrid retrieval reranking combines vector similarity with question keyword overlap.
- Fallback answers are more teaching-oriented and cite retrieved note chunks.
- Concept extraction now handles important multi-word terms more cleanly.
- The knowledge graph separates document nodes from concept nodes, adds related-concept links, search, stats, legend, and selected-node details.
- The frontend has a cleaner study workflow for upload, chat, source review, and graph inspection.

## Tech Stack

- Frontend: React, Vite, Tailwind CSS, Axios, React Router, Cytoscape.js
- Backend: FastAPI, Pydantic, Uvicorn
- AI/RAG: sentence-transformers, ChromaDB, Neo4j, optional OpenAI
- Modalities: pypdf, pytesseract, faster-whisper
- DevOps: Docker, Docker Compose

## Folder Structure

```text
notes-assistant-clear-explanations/
|-- frontend/
|-- backend/
|-- sample_data/
|-- docs/
|-- docker-compose.yml
|-- README.md
|-- .env.example
`-- .gitignore
```

## Run in VS Code Without Docker

Open the project folder in VS Code:

```powershell
cd notes-assistant-clear-explanations
code .
```

Backend:

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend, in a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`
- Swagger docs: `http://localhost:8000/docs`

Without Docker, ChromaDB and Neo4j may be unavailable. The backend will use in-memory fallbacks.

## Run With Docker Compose

```powershell
cd notes-assistant-clear-explanations
docker compose up --build
```

Open:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`
- Swagger docs: `http://localhost:8000/docs`
- Neo4j Browser: `http://localhost:7474`
- ChromaDB host port: `http://localhost:8001`

Neo4j login:

- Username: `neo4j`
- Password: `password`

## API Endpoints

- `GET /health` - service status and fallback modes
- `POST /upload` - upload and index a file
- `POST /query` - ask a question against indexed notes
- `GET /documents` - list indexed documents
- `GET /graph` - return graph nodes and edges

## Test the Sample Notes

1. Start the backend and frontend.
2. Open `http://localhost:3000/upload`.
3. Upload `sample_data/sample_notes.txt`.
4. Open `http://localhost:3000/chat`.
5. Ask: `How does graph retrieval help students?`
6. Open `http://localhost:3000/graph` to inspect the concept map.

## Environment

Copy `.env.example` to `.env` when you want custom settings.

```env
OPENAI_API_KEY=
LLM_PROVIDER=fallback
NEO4J_URI=bolt://neo4j:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=password
CHROMA_HOST=chromadb
CHROMA_PORT=8000
```

To use OpenAI, set:

```env
LLM_PROVIDER=openai
OPENAI_API_KEY=your_key_here
```
