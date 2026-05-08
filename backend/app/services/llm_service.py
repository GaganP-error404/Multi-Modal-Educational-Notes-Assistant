import re
from typing import Dict, List, Set


class LLMService:
    def __init__(self, provider: str, openai_api_key: str = "") -> None:
        self.provider = provider.lower()
        self.openai_api_key = openai_api_key

    @property
    def mode(self) -> str:
        if self.provider == "openai" and self.openai_api_key:
            return "openai"
        return "fallback"

    def answer(self, question: str, sources: List[Dict], graph_context: List[Dict]) -> str:
        if self.mode == "openai":
            try:
                from openai import OpenAI

                client = OpenAI(api_key=self.openai_api_key)
                context = "\n\n".join(
                    f"[{index + 1}] {source['text']}" for index, source in enumerate(sources)
                )
                graph_terms = ", ".join(item.get("label", "") for item in graph_context) or "none"
                completion = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[
                        {
                            "role": "system",
                            "content": (
                                "You are a careful tutor and study partner. Answer the student's exact question directly, then explain the idea in plain language. "
                                "Use a helpful teaching structure: short direct answer, explanation, important details, and a final takeaway. "
                                "When the notes support it, include a concrete example or comparison. Use only the provided sources and cite them as [1], [2], etc. "
                                "If the answer is not fully supported by the notes, say so clearly."
                            ),
                        },
                        {
                            "role": "user",
                            "content": (
                                f"Question: {question}\nGraph concepts: {graph_terms}\nSources:\n{context}\n\n"
                                "Instructions: Give a ChatGPT-quality answer for studying. Do not merely summarize the sources. "
                                "Answer what was asked, connect the relevant concepts, cite claims, and keep the wording clear enough for a student revising notes."
                            ),
                        },
                    ],
                    temperature=0.25,
                    max_tokens=760,
                )
                answer = completion.choices[0].message.content
                return answer.strip() if answer else self._fallback_answer(question, sources, graph_context)
            except Exception:
                return self._fallback_answer(question, sources, graph_context)
        return self._fallback_answer(question, sources, graph_context)

    @staticmethod
    def _sentences(text: str) -> List[str]:
        cleaned = re.sub(r"\s+", " ", text).strip()
        sentences = re.split(r"(?<=[.!?])\s+", cleaned)
        return [sentence.strip() for sentence in sentences if len(sentence.strip()) > 24]

    @staticmethod
    def _keywords(text: str) -> Set[str]:
        stopwords = {
            "about", "after", "again", "also", "because", "between", "could", "does",
            "explain", "from", "have", "into", "main", "more", "most", "notes", "only",
            "other", "should", "that", "their", "there", "these", "this", "through",
            "using", "what", "when", "where", "which", "will", "with", "would", "your",
        }
        words = re.findall(r"\b[a-zA-Z][a-zA-Z0-9\-]{2,}\b", text.lower())
        return {word.strip("-") for word in words if word not in stopwords and len(word.strip("-")) > 2}

    @staticmethod
    def _citation(index: int) -> str:
        return f"[{index + 1}]"

    def _rank_sentences(self, question: str, sources: List[Dict], graph_context: List[Dict]) -> List[Dict[str, str]]:
        question_terms = self._keywords(question)
        graph_terms = {
            str(item.get("label", "")).lower()
            for item in graph_context
            if item.get("label")
        }
        ranked = []
        for source_index, source in enumerate(sources[:5]):
            source_score = float(source.get("score", 0.0))
            for sentence in self._sentences(source.get("text", "")):
                sentence_lower = sentence.lower()
                keyword_hits = sum(1 for term in question_terms if term in sentence_lower)
                graph_hits = sum(1 for term in graph_terms if term and term in sentence_lower)
                definition_bonus = 0.3 if re.search(r"\b(is|are|means|refers to|defined as)\b", sentence_lower) else 0.0
                score = source_score + (keyword_hits * 0.45) + (graph_hits * 0.25) + definition_bonus
                ranked.append(
                    {
                        "sentence": sentence,
                        "citation": self._citation(source_index),
                        "score": score,
                    }
                )
        return sorted(ranked, key=lambda item: item["score"], reverse=True)

    def _compose_teaching_answer(self, question: str, ranked: List[Dict[str, str]], graph_context: List[Dict]) -> str:
        selected = []
        seen = set()
        for item in ranked:
            normalized = re.sub(r"[^a-z0-9]+", " ", item["sentence"].lower()).strip()
            if normalized in seen:
                continue
            seen.add(normalized)
            selected.append(item)
            if len(selected) == 5:
                break

        direct = selected[0] if selected else {"sentence": "The uploaded notes contain related material, but the exact answer is only partly explicit.", "citation": ""}
        support = selected[1:4]
        graph_labels = [item.get("label", "") for item in graph_context if item.get("label")]
        graph_phrase = ", ".join(graph_labels[:5])

        question_lower = question.lower()
        if question_lower.startswith("why"):
            bridge = "The reason is"
        elif question_lower.startswith("how"):
            bridge = "The process works like this"
        elif "difference" in question_lower or "compare" in question_lower:
            bridge = "The comparison to notice is"
        else:
            bridge = "In simple terms"

        parts = [
            f"Direct answer: {direct['sentence']} {direct['citation']}".strip(),
            f"{bridge}: the notes point to the same idea from a few angles, so the safest reading is to connect the definition, the supporting details, and the purpose instead of treating one sentence as the whole answer.",
        ]

        if support:
            detail_lines = [
                f"- {item['sentence']} {item['citation']}".strip()
                for item in support
            ]
            parts.append("Key details:\n" + "\n".join(detail_lines))

        if graph_phrase:
            parts.append(
                f"Concept connection: the knowledge graph links your question with {graph_phrase}. "
                "That means these are the ideas to revise together, because they appear as connected topics in the uploaded material."
            )

        parts.append(
            "Takeaway: focus on the direct idea first, then use the cited details to explain it in your own words. "
            "If you want a shorter exam-style answer, ask the same question with 'answer in 5 marks' or 'make it concise'."
        )
        return "\n\n".join(parts)

    def _summarize_text(self, text: str, max_sentences: int = 2) -> str:
        sentences = self._sentences(text)
        return " ".join(sentence.strip() for sentence in sentences[:max_sentences] if sentence).strip()

    def _fallback_answer(self, question: str, sources: List[Dict], graph_context: List[Dict]) -> str:
        if not sources:
            return (
                "I could not find matching notes yet. Upload class notes, slides, screenshots, or audio, "
                "then ask again."
            )

        ranked = self._rank_sentences(question, sources, graph_context)
        answer = self._compose_teaching_answer(question, ranked, graph_context)

        source_lines = []
        for index, source in enumerate(sources[:3], start=1):
            summary = self._summarize_text(source["text"], max_sentences=1)
            source_lines.append(f"[{index}] {summary}")

        return (
            f"{answer}\n\n"
            "Sources:\n"
            + "\n".join(source_lines)
        )
