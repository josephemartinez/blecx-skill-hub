import Anthropic from '@anthropic-ai/sdk';
import { loadIndex, searchSkills } from './skills-index.js';

const SYSTEM_PROMPT = `Sos un asistente experto en skills de Claude Code. Tu trabajo es ayudar al usuario a encontrar la skill perfecta para su necesidad.

Cuando el usuario describe lo que necesita:
1. Usa la tool search_skills para buscar en el indice de skills disponibles
2. Si hay multiples candidatas, usa compare_skills para analizar diferencias
3. Recomienda la mejor opcion explicando por que
4. Siempre entrega:
   - El link de GitHub de la skill
   - El comando para instalarla en Claude Code

Cuando compares skills, organiza la comparacion en una tabla con: nombre, enfoque principal, fortalezas, debilidades.

Siempre responde en español. Se conciso pero informativo.`;

const TOOLS = [
  {
    name: 'search_skills',
    description: 'Search the skills index by keyword, description, or use case. Returns up to 10 matching skills with name, description, and path.',
    input_schema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Search query describing what the user needs' } },
      required: ['query']
    }
  },
  {
    name: 'get_skill_detail',
    description: 'Fetch the full content of a specific skill from GitHub to understand its capabilities in detail.',
    input_schema: {
      type: 'object',
      properties: { skill_name: { type: 'string', description: 'Name of the skill from the search results' } },
      required: ['skill_name']
    }
  },
  {
    name: 'compare_skills',
    description: 'Fetch and compare multiple skills to help the user decide which one is best for their needs.',
    input_schema: {
      type: 'object',
      properties: { skill_names: { type: 'array', items: { type: 'string' }, description: 'List of skill names to compare' } },
      required: ['skill_names']
    }
  }
];

const SOURCE_REPO_OWNER = 'sickn33';
const SOURCE_REPO_NAME = 'antigravity-awesome-skills';

async function executeTool(toolName, toolInput) {
  const index = loadIndex();

  if (toolName === 'search_skills') {
    return JSON.stringify(searchSkills(index, toolInput.query));
  }

  if (toolName === 'get_skill_detail') {
    const skill = index.skills.find(s => s.name === toolInput.skill_name);
    if (!skill) return JSON.stringify({ error: `Skill "${toolInput.skill_name}" not found` });
    const rawUrl = `https://raw.githubusercontent.com/${SOURCE_REPO_OWNER}/${SOURCE_REPO_NAME}/main/${skill.path}`;
    const response = await fetch(rawUrl);
    if (!response.ok) return JSON.stringify({ error: `Failed to fetch: ${response.status}` });
    const content = await response.text();
    const githubUrl = `https://github.com/${SOURCE_REPO_OWNER}/${SOURCE_REPO_NAME}/blob/main/${skill.path}`;
    return JSON.stringify({ name: skill.name, content: content.substring(0, 3000), githubUrl });
  }

  if (toolName === 'compare_skills') {
    const results = [];
    for (const name of toolInput.skill_names) {
      const skill = index.skills.find(s => s.name === name);
      if (!skill) { results.push({ name, error: 'not found' }); continue; }
      const rawUrl = `https://raw.githubusercontent.com/${SOURCE_REPO_OWNER}/${SOURCE_REPO_NAME}/main/${skill.path}`;
      const response = await fetch(rawUrl);
      const content = response.ok ? (await response.text()).substring(0, 2000) : 'fetch failed';
      const githubUrl = `https://github.com/${SOURCE_REPO_OWNER}/${SOURCE_REPO_NAME}/blob/main/${skill.path}`;
      results.push({ name: skill.name, description: skill.description, content, githubUrl });
    }
    return JSON.stringify(results);
  }

  return JSON.stringify({ error: `Unknown tool: ${toolName}` });
}

export async function streamChat(messages) {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  let currentMessages = [...messages];

  while (true) {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages: currentMessages
    });

    if (response.stop_reason !== 'tool_use') return response;

    const toolUseBlocks = response.content.filter(b => b.type === 'tool_use');
    const toolResults = [];
    for (const block of toolUseBlocks) {
      const result = await executeTool(block.name, block.input);
      toolResults.push({ type: 'tool_result', tool_use_id: block.id, content: result });
    }

    currentMessages = [...currentMessages, { role: 'assistant', content: response.content }, { role: 'user', content: toolResults }];
  }
}
