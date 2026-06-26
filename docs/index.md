# AgenticTest3

> Owner: `group:default/team-agentic`

AgenticTest3 is an agentic application scaffolded by the **Backstage Agentic Application Builder** template. It exposes a REST API that runs each user query through a [LangGraph](https://langchain-ai.github.io/langgraphjs/) workflow before returning a response.

## Enabled modules


- **Guardrail (input + output)** — LLM classifier that blocks harmful or off-topic queries before they reach the agent, and validates the response before it is returned


- **RAG** — retrieves relevant context from a [Qdrant Cloud](https://qdrant.tech) vector store and injects it into the LLM prompt


- **Web Search** — calls a Brave Search MCP server for real-time web results

- **LLM** — [ChatOpenAI](https://platform.openai.com/docs/models) generates the final grounded response

## API

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/chat` | Submit a query and receive an LLM-generated response |
| `GET` | `/health` | Liveness probe |

### Example request

```bash
curl -X POST http://localhost:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{ "query": "What are the main benefits of vector databases?" }'
```

```json
{ "response": "Vector databases are optimised for storing and querying high-dimensional embeddings..." }
```

## Getting started

```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.example .env

# Start the server
npm start
```

See the [README](https://github.com/AI-and-F/AgenticTest3/blob/main/README.md) for full setup instructions and the [Architecture](https://github.com/AI-and-F/AgenticTest3/blob/main/architecture.md) document for diagrams and technical details.
