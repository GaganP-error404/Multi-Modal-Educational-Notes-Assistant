# Literature Survey

## Paper

Yao et al., "ReAct: Synergizing Reasoning and Acting in Language Models"

## Problem Addressed

Large language models can generate fluent answers, but they may hallucinate when they rely only on internal parameters. Separately, action-only systems can call tools or search environments, but they may lack reasoning traces that guide effective decisions. ReAct addresses the gap between reasoning and external action.

## Main Idea

ReAct interleaves reasoning steps with actions. The model thinks about what it needs, performs an action such as search or lookup, observes the result, and then continues reasoning. This creates a loop of:

1. Reasoning about the problem.
2. Acting in an environment.
3. Observing new evidence.
4. Updating the answer.

## Relationship to Agentic Workflows

Agentic systems need to choose tools, use results, and adapt. ReAct is a foundation for these workflows because it shows that explicit reasoning plus tool use can improve factuality, interpretability, and task completion.

Modern agent patterns often extend ReAct with memory, planners, tool registries, retrieval systems, and protocol-based tool access such as MCP. These additions make the same reasoning-action loop easier to scale across real applications.

## Connection to This Project

The Multi-Modal Educational Notes Assistant follows a ReAct-like pattern in a production-style RAG system:

1. It receives a student question and processes the intent.
2. It acts by searching ChromaDB for relevant chunks.
3. It acts again by retrieving related concepts from Neo4j.
4. It observes the retrieved notes and graph context.
5. It generates a grounded answer with citations.

The project does not expose chain-of-thought reasoning to users, but the architecture reflects the core ReAct lesson: answers should be grounded in external evidence and tool outputs.

## MCP and Tool-Oriented Design

MCP, or Model Context Protocol, is relevant because it standardizes how AI systems connect to external tools and context providers. This project is not an MCP server, but its internal service design is compatible with that mindset:

- `document_processor.py` is a document extraction tool boundary.
- `embeddings.py` is an embedding tool boundary.
- `vector_store.py` is a retrieval tool boundary.
- `graph_store.py` is a graph knowledge tool boundary.
- `llm_service.py` is an answer generation tool boundary.

The result is easier to replace, test, and extend.
