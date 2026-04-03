import { deleteCategory, renameCategory } from '../../../../lib/github.js';

export async function DELETE(request, { params }) {
  try {
    const { name } = await params;
    const result = await deleteCategory(name);
    if (result.error === 'has_skills') return Response.json(result, { status: 409 });
    return Response.json(result);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const { name } = await params;
    const { newName } = await request.json();
    if (!newName || !/^[a-z0-9-]+$/.test(newName)) {
      return Response.json({ error: 'Invalid new category name' }, { status: 400 });
    }
    const result = await renameCategory(name, newName);
    return Response.json(result);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
