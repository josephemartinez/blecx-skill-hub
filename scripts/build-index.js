import { Octokit } from '@octokit/rest';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';

const REPO_OWNER = 'sickn33';
const REPO_NAME = 'antigravity-awesome-skills';
const SKILLS_PREFIX = 'plugins/antigravity-awesome-skills-claude/skills/';

async function buildIndex() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) { console.error('GITHUB_TOKEN env var required'); process.exit(1); }
  const octokit = new Octokit({ auth: token });
  console.log('Fetching repo tree...');
  const { data: tree } = await octokit.rest.git.getTree({ owner: REPO_OWNER, repo: REPO_NAME, tree_sha: 'HEAD', recursive: 'true' });
  const skillFiles = tree.tree.filter(i => i.type === 'blob' && i.path.startsWith(SKILLS_PREFIX) && i.path.endsWith('/SKILL.md'));
  console.log(`Found ${skillFiles.length} skill files. Fetching metadata...`);
  const skills = [];
  for (let i = 0; i < skillFiles.length; i++) {
    const file = skillFiles[i];
    try {
      const rawUrl = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/main/${file.path}`;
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
      if ((i + 1) % 50 === 0) console.log(`  processed ${i + 1}/${skillFiles.length}`);
    } catch (err) { console.warn(`  skipped ${file.path}: ${err.message}`); }
  }
  const index = { source: `${REPO_OWNER}/${REPO_NAME}`, built: new Date().toISOString(), count: skills.length, skills };
  const outPath = join(process.cwd(), 'data', 'skills-index.json');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(index, null, 2));
  console.log(`Index written to ${outPath} (${skills.length} skills)`);
}

buildIndex().catch(err => { console.error(err); process.exit(1); });
