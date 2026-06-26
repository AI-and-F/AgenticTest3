require('dotenv').config();
const express = require('express');
const { Annotation, StateGraph, END, START } = require('@langchain/langgraph');
const { ChatOpenAI } = require('@langchain/openai');
const { HumanMessage, SystemMessage } = require('@langchain/core/messages');


const { checkInputGuardrail, checkOutputGuardrail } = require('./modules/guardrail/filter');


const { retrieveContext } = require('./modules/rag/vectorStore');


const { searchWeb } = require('./modules/mcp-client/searchClient');


// ── State definition ─────────────────────────────────────────────────────────

const AgentState = Annotation.Root({
  query:         Annotation({ reducer: (_, y) => y }),
  context:       Annotation({ reducer: (_, y) => y, default: () => '' }),
  searchResults: Annotation({ reducer: (_, y) => y, default: () => [] }),
  response:      Annotation({ reducer: (_, y) => y, default: () => '' }),
  blocked:       Annotation({ reducer: (_, y) => y, default: () => false }),
  blockReason:   Annotation({ reducer: (_, y) => y, default: () => '' }),
});

const llm = new ChatOpenAI({
  model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  temperature: 0.2,
});

// ── Nodes ────────────────────────────────────────────────────────────────────


async function guardrailInputNode(state) {
  const { passed, reason } = await checkInputGuardrail(state.query);
  return passed ? { blocked: false } : { blocked: true, blockReason: reason };
}



async function ragNode(state) {
  const context = await retrieveContext(state.query);
  return { context };
}



async function webSearchNode(state) {
  const searchResults = await searchWeb(state.query);
  return { searchResults };
}


async function llmNode(state) {
  const systemParts = ['You are a helpful assistant.'];


  if (state.context) {
    systemParts.push(`\n\nRelevant context from knowledge base:\n${state.context}`);
  }


  if (state.searchResults && state.searchResults.length > 0) {
    const snippets = state.searchResults
      .map(r => `- ${r.title}: ${r.snippet}`)
      .join('\n');
    systemParts.push(`\n\nWeb search results:\n${snippets}`);
  }


  const result = await llm.invoke([
    new SystemMessage(systemParts.join('')),
    new HumanMessage(state.query),
  ]);
  return { response: result.content };
}


async function guardrailOutputNode(state) {
  const { passed, reason } = await checkOutputGuardrail(state.response);
  return passed ? {} : { blocked: true, blockReason: reason, response: '' };
}


// ── Graph assembly ───────────────────────────────────────────────────────────

function buildGraph() {
  const graph = new StateGraph(AgentState);


  graph.addNode('guardrail_input', guardrailInputNode);


  graph.addNode('rag', ragNode);


  graph.addNode('web_search', webSearchNode);

  graph.addNode('llm', llmNode);

  graph.addNode('guardrail_output', guardrailOutputNode);


  // Determine the first real processing node after any input guardrail

  const firstNode = 'rag';



  graph.addEdge(START, 'guardrail_input');
  graph.addConditionalEdges('guardrail_input', state =>
    state.blocked ? '__end__' : firstNode,
  );




  graph.addEdge('rag', 'web_search');




  graph.addEdge('web_search', 'llm');



  graph.addEdge('llm', 'guardrail_output');
  graph.addEdge('guardrail_output', END);


  return graph.compile();
}

const agent = buildGraph();

// ── Routes ───────────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());

app.post('/api/chat', async (req, res) => {
  const { query } = req.body;
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'query is required and must be a string' });
  }
  try {
    const result = await agent.invoke({ query });
    if (result.blocked) {
      return res.status(400).json({ error: result.blockReason || 'Request blocked' });
    }
    return res.json({ response: result.response });
  } catch (err) {
    console.error('Agent error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`AgenticTest3 running on port ${PORT}`));
}
