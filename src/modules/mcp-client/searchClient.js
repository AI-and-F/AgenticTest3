require('dotenv').config();
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');

let mcpClient = null;

async function getMCPClient() {
  if (mcpClient) return mcpClient;

  const transport = new StdioClientTransport({
    command: process.env.MCP_SEARCH_COMMAND || 'npx',
    args: (process.env.MCP_SEARCH_ARGS || '-y @modelcontextprotocol/server-brave-search').split(' '),
    env: { ...process.env, BRAVE_API_KEY: process.env.BRAVE_API_KEY },
  });

  mcpClient = new Client({ name: 'AgenticTest3', version: '1.0.0' });
  await mcpClient.connect(transport);
  return mcpClient;
}

/**
 * Search the web via the Brave Search MCP server.
 * @param {string} query
 * @param {number} maxResults
 * @returns {Promise<Array<{ title: string, url: string, snippet: string }>>}
 */
async function searchWeb(query, maxResults = 5) {
  try {
    const client = await getMCPClient();
    const result = await client.callTool({
      name: 'brave_web_search',
      arguments: { query, count: maxResults },
    });

    const text = result.content?.[0]?.text;
    if (!text) return [];

    return (JSON.parse(text).results ?? []).map(r => ({
      title: r.title,
      url: r.url,
      snippet: r.description,
    }));
  } catch (err) {
    console.error('MCP web search error:', err.message);
    return [];
  }
}

module.exports = { searchWeb };
