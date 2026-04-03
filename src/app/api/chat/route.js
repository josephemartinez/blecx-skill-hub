import { streamChat } from '../../../lib/claude.js';

export async function POST(request) {
  try {
    const { messages } = await request.json();
    if (!messages || !Array.isArray(messages)) {
      return Response.json({ error: 'messages array required' }, { status: 400 });
    }
    const response = await streamChat(messages);
    const textContent = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
    return Response.json({ role: 'assistant', content: textContent });
  } catch (err) {
    console.error('Chat API error:', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
