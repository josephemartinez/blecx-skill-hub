import { loadIndex, searchSkills } from '../../../lib/skills-index.js';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    if (!query || !query.trim()) {
      return Response.json({ error: 'q parameter required' }, { status: 400 });
    }

    const index = loadIndex();
    const results = searchSkills(index, query.trim());

    // Add GitHub URLs to results
    const enriched = results.map(skill => ({
      ...skill,
      githubUrl: `https://github.com/sickn33/antigravity-awesome-skills/blob/main/${skill.path}`
    }));

    return Response.json({ results: enriched, total: enriched.length });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
