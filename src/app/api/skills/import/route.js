import { generateSkillFile } from '../../../../lib/generator.js';
import { publishSkill } from '../../../../lib/github.js';

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, displayName, description, category, scope, sourceUrl, triggers, instructions, personalNotes } = body;
    if (!name || !category) return Response.json({ error: 'name and category required' }, { status: 400 });
    const content = generateSkillFile({
      name, displayName: displayName || name, description: description || '',
      category, scope: scope || 'global', sourceUrl: sourceUrl || '',
      triggers: triggers || [], instructions: instructions || '',
      personalNotes: personalNotes || '', addedDate: new Date().toISOString().split('T')[0]
    });
    const parsed = sourceUrl ? sourceUrl.match(/github\.com\/([^/]+\/[^/]+)/) : null;
    const sourceRepo = parsed ? parsed[1] : 'unknown';
    const result = await publishSkill({
      token: process.env.GITHUB_TOKEN, owner: process.env.SKILLS_REPO_OWNER,
      repo: process.env.SKILLS_REPO_NAME, branch: process.env.SKILLS_DEFAULT_BRANCH || 'main',
      skillName: name, category, content, sourceRepo
    });
    return Response.json(result);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
