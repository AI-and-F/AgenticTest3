const request = require('supertest');

// Mock expensive external calls before loading the app
jest.mock('../src/modules/guardrail/filter', () => ({
  checkInputGuardrail: jest.fn().mockResolvedValue({ passed: true, reason: '' }),
  checkOutputGuardrail: jest.fn().mockResolvedValue({ passed: true, reason: '' }),
}), { virtual: true });

jest.mock('../src/modules/rag/vectorStore', () => ({
  retrieveContext: jest.fn().mockResolvedValue('mocked context'),
}), { virtual: true });

jest.mock('../src/modules/mcp-client/searchClient', () => ({
  searchWeb: jest.fn().mockResolvedValue([]),
}), { virtual: true });

jest.mock('@langchain/openai', () => ({
  ChatOpenAI: jest.fn().mockImplementation(() => ({
    invoke: jest.fn().mockResolvedValue({ content: 'mocked LLM response' }),
  })),
  OpenAIEmbeddings: jest.fn().mockImplementation(() => ({
    embedQuery: jest.fn().mockResolvedValue(new Array(1536).fill(0)),
  })),
}));

const app = require('../src/app');

describe('GET /health', () => {
  it('returns 200 with status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('POST /api/chat', () => {
  it('returns 400 when query is missing', async () => {
    const res = await request(app).post('/api/chat').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('returns 400 when query is not a string', async () => {
    const res = await request(app).post('/api/chat').send({ query: 123 });
    expect(res.status).toBe(400);
  });

  it('returns a response for a valid query', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ query: 'Hello, world!' });
    expect(res.status).toBe(200);
    expect(res.body.response).toBe('mocked LLM response');
  });
});
