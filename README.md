# AgenticTest3

> Agentic application scaffolded by the **Backstage Agentic Application Builder** template.  
> Owner: `group:default/team-agentic`

Exposes a `POST /api/chat` REST endpoint that runs each user query through a **LangGraph** workflow before returning a response. The workflow was assembled from the modules selected at scaffold time:

- **Guardrail (input)** — LLM classifier that blocks harmful or off-topic queries before they reach the agent
- **RAG** — retrieves relevant context from a **Qdrant Cloud** vector store and injects it into the LLM prompt
- **Web Search** — calls a **Brave Search MCP server** for real-time results
- **LLM** — ChatOpenAI generates the final grounded response
- **Guardrail (output)** — LLM classifier validates the response before it is returned to the caller


See [architecture.md](./architecture.md) for diagrams, state graph details, and the full API reference.

---

## Prerequisites

- Node.js ≥ 18
- An **OpenAI API key**
- A **Qdrant Cloud** cluster (free tier at [cloud.qdrant.io](https://cloud.qdrant.io))
- A **Brave Search API key** (free tier at [brave.com/search/api](https://brave.com/search/api/))


---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Fill in your API keys in .env

# 3. Start the server
npm start

# Development mode (hot reload)
npm run dev
```

---

## API

### `POST /api/chat`

```bash
curl -X POST http://localhost:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{ "query": "What are the main benefits of vector databases?" }'
```

**200 OK**
```json
{ "response": "Vector databases are optimised for storing and querying high-dimensional embeddings..." }
```

**400 — blocked or bad input**
```json
{ "error": "Query contains harmful content" }
```

### `GET /health`

```bash
curl http://localhost:3000/health
# { "status": "ok" }
```

---

## Tests

```bash
npm test
```

Tests mock all external calls (OpenAI, Qdrant, MCP) so they run offline with no API keys required.

---

## Project structure

```
src/
├── app.js                            # Express server + LangGraph workflow
└── modules/
    ├── guardrail/
    │   └── filter.js                 # Input & output LLM classifiers
    ├── rag/
    │   └── vectorStore.js            # Qdrant Cloud embed / upsert / retrieve
    └── mcp-client/
        └── searchClient.js           # Brave Search via MCP stdio transport
tests/
└── app.test.js                       # Jest integration tests
architecture.md                       # Diagrams and full technical reference
.env.example                          # Environment variable template
```

---

## Adding documents to the vector store

Use the `upsert` helper exported from `src/modules/rag/vectorStore.js`:

```js
const { upsert } = require('./src/modules/rag/vectorStore');

await upsert([
  { id: 1, text: 'Qdrant is a vector similarity search engine.', metadata: { source: 'docs' } },
  { id: 2, text: 'LangGraph lets you build stateful multi-actor LLM applications.', metadata: { source: 'docs' } },
]);
```

The collection name defaults to `AgenticTest3` and can be overridden via `QDRANT_COLLECTION`.

