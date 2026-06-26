# Architecture: AgenticTest3

Scaffolded by the **Backstage Agentic Application Builder** template.  
Owner: `group:default/team-agentic`

---

## Enabled modules

| Module | Status |
|--------|--------|
| LLM — ChatOpenAI | ✅ always on |
| Guardrails (input + output) | ✅ enabled |
| RAG — Qdrant Cloud | ✅ enabled |
| Web Search — MCP / Brave | ✅ enabled |

---

## Architecture diagram

```mermaid
graph TD
    Client[Client Application] -->|POST /api/chat| GW[Express Gateway]


    GW --> GI[Guardrail — Input Filter\nLLM classifier]
    GI -->|blocked| E1[400 Bad Request]
    GI -->|passed| RAG



    RAG[RAG — Qdrant Context Retrieval] --> WS



    WS[Web Search — Brave MCP Client] --> LLM


    LLM[LLM Node — ChatOpenAI]


    LLM --> GO[Guardrail — Output Filter\nLLM classifier]
    GO -->|blocked| E2[400 Bad Request]
    GO -->|passed| RES[200 JSON Response]

```

---

## LangGraph state graph

The `StateGraph` is assembled at startup. Each enabled module is a node; edges are wired in sequence.

### State shape

| Field | Type | Description |
|-------|------|-------------|
| `query` | `string` | User input from the request body |
| `context` | `string` | RAG-retrieved text chunks (if RAG enabled) |
| `searchResults` | `array` | Brave Search results (if web search enabled) |
| `response` | `string` | Final LLM-generated answer |
| `blocked` | `boolean` | Set to `true` by a guardrail that rejects the request |
| `blockReason` | `string` | Human-readable reason for the block |

### Node execution order

```
START
  → guardrail_input   (blocks → END)
  → rag
  → web_search
  → llm
  → guardrail_output  (blocks → END)
→ END
```

---

## API reference

### `POST /api/chat`

**Request**
```json
{ "query": "Explain the concept of vector embeddings" }
```

**200 OK**
```json
{ "response": "Vector embeddings are numerical representations..." }
```

**400 — blocked by guardrail**
```json
{ "error": "Query contains harmful content" }
```

**400 — missing query**
```json
{ "error": "query is required and must be a string" }
```

**500 — unhandled error**
```json
{ "error": "Internal server error" }
```

### `GET /health`
```json
{ "status": "ok" }
```

---

## Environment variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | ✅ | — | OpenAI API key |
| `OPENAI_MODEL` | — | `gpt-4o-mini` | Chat model |
| `QDRANT_URL` | ✅ | — | Qdrant Cloud cluster URL |
| `QDRANT_API_KEY` | ✅ | — | Qdrant API key |
| `QDRANT_COLLECTION` | — | `AgenticTest3` | Collection name |
| `OPENAI_EMBEDDING_MODEL` | — | `text-embedding-3-small` | Embedding model |
| `BRAVE_API_KEY` | ✅ | — | Brave Search API key |
| `MCP_SEARCH_COMMAND` | — | `npx` | MCP server launch command |
| `MCP_SEARCH_ARGS` | — | `-y @modelcontextprotocol/server-brave-search` | MCP server args |
| `PORT` | — | `3000` | HTTP listen port |
