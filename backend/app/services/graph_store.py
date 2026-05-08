from typing import Any, Dict, List


class GraphStore:
    def __init__(self, uri: str, username: str, password: str) -> None:
        self.driver = None
        self.fallback = True
        self.nodes: Dict[str, Dict[str, Any]] = {}
        self.edges: List[Dict[str, Any]] = []
        try:
            from neo4j import GraphDatabase

            self.driver = GraphDatabase.driver(uri, auth=(username, password))
            self.driver.verify_connectivity()
            self.fallback = False
        except Exception:
            self.driver = None

    @property
    def mode(self) -> str:
        return "neo4j" if self.driver else "in-memory"

    def add_document(self, document_id: str, filename: str, modality: str, concepts: List[str]) -> None:
        if self.driver:
            with self.driver.session() as session:
                session.execute_write(self._merge_document, document_id, filename, modality, concepts)
            return

        document_key = f"document:{document_id}"
        self.nodes[document_key] = {
            "id": document_key,
            "label": filename,
            "type": "Document",
            "modality": modality,
        }
        for concept in concepts:
            concept_key = f"concept:{concept.lower()}"
            self.nodes[concept_key] = {"id": concept_key, "label": concept, "type": "Concept"}
            self.edges.append(
                {
                    "id": f"{document_key}->{concept_key}",
                    "source": document_key,
                    "target": concept_key,
                    "label": "MENTIONS",
                    "weight": 1,
                }
            )
        for left, right in zip(concepts, concepts[1:]):
            left_key = f"concept:{left.lower()}"
            right_key = f"concept:{right.lower()}"
            edge_id = f"{left_key}->{right_key}"
            if left_key != right_key and not any(edge["id"] == edge_id for edge in self.edges):
                self.edges.append(
                    {
                        "id": edge_id,
                        "source": left_key,
                        "target": right_key,
                        "label": "RELATED",
                        "weight": 0.5,
                    }
                )

    @staticmethod
    def _merge_document(tx, document_id: str, filename: str, modality: str, concepts: List[str]) -> None:
        tx.run(
            """
            MERGE (d:Document {id: $document_id})
            SET d.filename = $filename, d.modality = $modality
            WITH d
            UNWIND $concepts AS concept
            MERGE (c:Concept {name: concept})
            MERGE (d)-[:MENTIONS]->(c)
            WITH collect(c) AS concepts
            WHERE size(concepts) > 1
            UNWIND range(0, size(concepts) - 2) AS index
            WITH concepts[index] AS left, concepts[index + 1] AS right
            WHERE left <> right
            MERGE (left)-[:RELATED]->(right)
            """,
            document_id=document_id,
            filename=filename,
            modality=modality,
            concepts=concepts,
        )

    def get_graph(self) -> Dict[str, Any]:
        if self.driver:
            with self.driver.session() as session:
                records = session.run(
                    """
                    MATCH (n)
                    OPTIONAL MATCH (n)-[r]->(m)
                    RETURN n, r, m
                    LIMIT 250
                    """
                )
                nodes: Dict[str, Dict[str, Any]] = {}
                edges: List[Dict[str, Any]] = []
                for record in records:
                    for alias in ("n", "m"):
                        node = record.get(alias)
                        if node:
                            labels = list(node.labels)
                            node_id = str(node.get("id") or node.get("name") or node.element_id)
                            nodes[node_id] = {
                                "id": node_id,
                                "label": node.get("filename") or node.get("name") or node_id,
                                "type": labels[0] if labels else "Node",
                            }
                    relationship = record.get("r")
                    source = record.get("n")
                    target = record.get("m")
                    if relationship and source and target:
                        source_id = str(source.get("id") or source.get("name") or source.element_id)
                        target_id = str(target.get("id") or target.get("name") or target.element_id)
                        edges.append(
                            {
                                "id": relationship.element_id,
                                "source": source_id,
                                "target": target_id,
                                "label": relationship.type,
                                "weight": 0.5 if relationship.type == "RELATED" else 1,
                            }
                        )
                return {"nodes": list(nodes.values()), "edges": edges, "fallback": False}

        return {"nodes": list(self.nodes.values()), "edges": self.edges, "fallback": True}

    def related_concepts(self, question: str, limit: int = 5) -> List[Dict[str, Any]]:
        terms = {term.lower().strip("?.!,") for term in question.split() if len(term) > 3}
        graph = self.get_graph()
        matches = [
            node for node in graph["nodes"]
            if node.get("type") == "Concept" and any(term in node.get("label", "").lower() for term in terms)
        ]
        if len(matches) >= limit:
            return matches[:limit]

        connected_ids = {
            edge["target"]
            for edge in graph["edges"]
            if any(match["id"] == edge["source"] for match in matches)
        }
        connected = [
            node for node in graph["nodes"]
            if node.get("id") in connected_ids and node not in matches
        ]
        return (matches + connected)[:limit]
