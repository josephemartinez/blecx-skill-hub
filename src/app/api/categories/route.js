import { listCategories, createCategory } from '../../../lib/github.js';

export async function GET() {
  try {
    const categories = await listCategories();
    return Response.json({ categories });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { name } = await request.json();
    if (!name || !/^[a-z0-9-]+$/.test(name)) {
      return Response.json({ error: 'Invalid category name. Use lowercase, numbers, hyphens only.' }, { status: 400 });
    }
    const result = await createCategory(name);
    return Response.json(result);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
