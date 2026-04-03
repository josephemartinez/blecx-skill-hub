import { readFileSync } from 'fs';
import { join } from 'path';

let cachedIndex = null;

export function loadIndex() {
  if (cachedIndex) return cachedIndex;
  const indexPath = join(process.cwd(), 'data', 'skills-index.json');
  cachedIndex = JSON.parse(readFileSync(indexPath, 'utf-8'));
  return cachedIndex;
}

export function searchSkills(index, query) {
  const terms = query.toLowerCase().split(/\s+/);
  const scored = index.skills.map(skill => {
    const text = `${skill.name} ${skill.description} ${(skill.tags || []).join(' ')}`.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (skill.name.toLowerCase().includes(term)) score += 3;
      if (skill.description.toLowerCase().includes(term)) score += 2;
      if ((skill.tags || []).some(t => t.toLowerCase().includes(term))) score += 1;
    }
    return { ...skill, score };
  });
  return scored.filter(s => s.score > 0).sort((a, b) => b.score - a.score).slice(0, 10).map(({ score, ...rest }) => rest);
}
