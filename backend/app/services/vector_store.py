import math
import re
from typing import Any, Dict, List


class VectorStore:
    def __init__(self, host: str, port: int) -> None:
        self.collection = None
        self.fallback_items: List[Dict[str, Any]] = []
        self.mode = "in-memory"
        try:
            import chromadb

            client = chromadb.HttpClient(host=host, port=port)
            self.collection = client.get_or_create_collection("educational_notes")
            self.mode = "chromadb"
        except Exception:
            self.collection = None

    def add_chunks(self, ids: List[str], texts: List[str], embeddings: List[List[float]], metadatas: List[Dict[str, Any]]) -> None:
        if self.collection:
            self.collection.add(ids=ids, documents=texts, embeddings=embeddings, metadatas=metadatas)
            return
        for chunk_id, text, embedding, metadata in zip(ids, texts, embeddings, metadatas):
            self.fallback_items.append(
                {"id": chunk_id, "text": text, "embedding": embedding, "metadata": metadata}
            )

    def search(self, query_embedding: List[float], top_k: int = 5, query_text: str = "") -> List[Dict[str, Any]]:
        requested = max(top_k, min(top_k * 3, 12))
        if self.collection:
            result = self.collection.query(query_embeddings=[query_embedding], n_results=requested)
            documents = result.get("documents", [[]])[0]
            metadatas = result.get("metadatas", [[]])[0]
            ids = result.get("ids", [[]])[0]
            distances = result.get("distances", [[]])[0]
            items = []
            for chunk_id, text, metadata, distance in zip(ids, documents, metadatas, distances):
                items.append(
                    {
                        "id": chunk_id,
                        "text": text,
                        "metadata": metadata,
                        "score": max(0.0, 1.0 - float(distance)),
                    }
                )
            return self._rerank(items, query_text)[:top_k]

        scored = []
        for item in self.fallback_items:
            score = self._cosine(query_embedding, item["embedding"])
            scored.append({**item, "score": score})
        return self._rerank(scored, query_text)[:top_k]

    @staticmethod
    def _cosine(a: List[float], b: List[float]) -> float:
        numerator = sum(x * y for x, y in zip(a, b))
        left = math.sqrt(sum(x * x for x in a)) or 1.0
        right = math.sqrt(sum(y * y for y in b)) or 1.0
        return numerator / (left * right)

    @staticmethod
    def _keywords(text: str) -> List[str]:
        stopwords = {
            "about", "after", "again", "also", "because", "between", "could", "does",
            "from", "have", "into", "more", "most", "notes", "only", "other", "should",
            "that", "their", "there", "these", "this", "through", "using", "what", "when",
            "where", "which", "will", "with", "would", "your",
        }
        words = re.findall(r"\b[a-zA-Z][a-zA-Z0-9\-]{2,}\b", text.lower())
        return [word.strip("-") for word in words if word not in stopwords and len(word.strip("-")) > 2]

    @classmethod
    def _lexical_score(cls, query_text: str, candidate_text: str) -> float:
        keywords = cls._keywords(query_text)
        if not keywords:
            return 0.0
        candidate_lower = candidate_text.lower()
        matches = sum(1 for keyword in keywords if keyword in candidate_lower)
        phrase_bonus = 0.25 if query_text.lower().strip(" ?.!") in candidate_lower else 0.0
        return min(1.0, matches / max(len(set(keywords)), 1)) + phrase_bonus

    @classmethod
    def _rerank(cls, items: List[Dict[str, Any]], query_text: str) -> List[Dict[str, Any]]:
        if not query_text:
            return sorted(items, key=lambda value: value["score"], reverse=True)

        reranked = []
        for item in items:
            lexical = cls._lexical_score(query_text, item.get("text", ""))
            combined = (float(item.get("score", 0.0)) * 0.68) + (lexical * 0.32)
            reranked.append({**item, "score": combined})
        return sorted(reranked, key=lambda value: value["score"], reverse=True)
