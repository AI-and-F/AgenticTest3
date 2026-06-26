require('dotenv').config();
const { QdrantClient } = require('@qdrant/js-client-rest');
const { OpenAIEmbeddings } = require('@langchain/openai');

const client = new QdrantClient({
  url: process.env.QDRANT_URL,
  apiKey: process.env.QDRANT_API_KEY,
});

const embeddings = new OpenAIEmbeddings({
  model: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
});

const COLLECTION = process.env.QDRANT_COLLECTION || 'AgenticTest3';

async function embed(text) {
  return embeddings.embedQuery(text);
}

/**
 * Upsert documents into the Qdrant collection.
 * @param {Array<{ id?: string|number, text: string, metadata?: object }>} documents
 */
async function upsert(documents) {
  const points = await Promise.all(
    documents.map(async (doc, i) => ({
      id: doc.id ?? i,
      vector: await embed(doc.text),
      payload: { text: doc.text, ...(doc.metadata ?? {}) },
    })),
  );
  await client.upsert(COLLECTION, { wait: true, points });
}

/**
 * Retrieve the most relevant context chunks for a query.
 * @param {string} query
 * @param {number} topK
 * @returns {Promise<string>} concatenated text of matching chunks
 */
async function retrieveContext(query, topK = 5) {
  const vector = await embed(query);
  const results = await client.search(COLLECTION, {
    vector,
    limit: topK,
    with_payload: true,
  });
  return results.map(r => r.payload.text).join('\n\n');
}

module.exports = { embed, upsert, retrieveContext };
