import { streamChat } from '../../../lib/claude.js';

export async function POST(request) {
  try {
    const { messages } = await request.json();
    if (!messages || !Array.isArray(messages)) {
      return Response.json({ error: 'messages array required' }, { status: 400 });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return Response.json({
        error: 'ANTHROPIC_API_KEY no configurada. Usa la busqueda rapida o configura tu API key en Vercel.',
        code: 'NO_API_KEY'
      }, { status: 503 });
    }

    const response = await streamChat(messages);
    const textContent = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
    return Response.json({ role: 'assistant', content: textContent });
  } catch (err) {
    console.error('Chat API error:', err);

    // Handle Anthropic billing errors
    if (err.message?.includes('credit balance') || err.status === 400) {
      return Response.json({
        error: 'Tu cuenta de Anthropic no tiene creditos. Anda a console.anthropic.com > Plans & Billing para cargar creditos. Mientras tanto, usa la busqueda rapida.',
        code: 'NO_CREDITS'
      }, { status: 402 });
    }

    return Response.json({ error: err.message }, { status: 500 });
  }
}
