import { moveSkill } from '../../../../../lib/github.js';

export async function POST(request, { params }) {
  try {
    const { name } = await params;
    const { from, to } = await request.json();
    if (!from || !to) return Response.json({ error: 'from and to required' }, { status: 400 });
    const result = await moveSkill(name, from, to);
    return Response.json(result);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
