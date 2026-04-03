import { Octokit } from '@octokit/rest';
import { writeFileSync } from 'fs';
import { join } from 'path';

const SOURCE_OWNER = 'sickn33';
const SOURCE_REPO = 'antigravity-awesome-skills';
const SKILLS_PREFIX = 'plugins/antigravity-awesome-skills-claude/skills/';

export async function POST() {
  try {
    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
    const { data: tree } = await octokit.rest.git.getTree({ owner: SOURCE_OWNER, repo: SOURCE_REPO, tree_sha: 'HEAD', recursive: 'true' });
    const skillFiles = tree.tree.filter(i => i.type === 'blob' && i.path.startsWith(SKILLS_PREFIX) && i.path.endsWith('/SKILL.md'));
    const skills = [];
    for (const file of skillFiles) {
      try {
        const rawUrl = `https://raw.githubusercontent.com/${SOURCE_OWNER}/${SOURCE_REPO}/main/${file.path}`;
        const response = await fetch(rawUrl);
        const content = await response.text();
        const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
        const meta = {};
        if (fmMatch) {
          for (const line of fmMatch[1].split('\n')) {
            const idx = line.indexOf(':');
            if (idx === -1) continue;
            meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
          }
        }
        const skillSlug = file.path.replace(SKILLS_PREFIX, '').split('/')[0];
        skills.push({ name: meta.name || skillSlug, description: (meta.description || '').replace(/^["']|["']$/g, ''), path: file.path, tags: skillSlug.split('-').filter(t => t.length > 2) });
      } catch { /* skip */ }
    }
    const index = { source: `${SOURCE_OWNER}/${SOURCE_REPO}`, built: new Date().toISOString(), count: skills.length, skills };
    writeFileSync(join(process.cwd(), 'data', 'skills-index.json'), JSON.stringify(index, null, 2));
    return Response.json({ rebuilt: true, count: skills.length });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
