import { listSkillsByCategory } from '../../../../lib/github.js';

export async function GET() {
  try {
    const data = await listSkillsByCategory();
    return Response.json(data);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
