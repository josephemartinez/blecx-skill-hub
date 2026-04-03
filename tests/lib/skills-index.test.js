import { describe, it, expect } from 'vitest';
import { searchSkills } from '../../src/lib/skills-index.js';

const mockIndex = {
  skills: [
    { name: 'pdf-creator', description: 'Create and manipulate PDF files', path: 'skills/pdf-creator/SKILL.md', tags: ['pdf', 'document'] },
    { name: 'ad-creative', description: 'Create paid ad creative for Google, Meta', path: 'skills/ad-creative/SKILL.md', tags: ['marketing', 'ads'] },
    { name: 'copywriting', description: 'Write compelling copy for landing pages', path: 'skills/copywriting/SKILL.md', tags: ['marketing', 'writing'] },
    { name: 'docker-compose', description: 'Generate Docker Compose configurations', path: 'skills/docker-compose/SKILL.md', tags: ['devops', 'docker'] }
  ]
};

describe('searchSkills', () => {
  it('finds skills by name match', () => {
    const results = searchSkills(mockIndex, 'pdf');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name).toBe('pdf-creator');
  });
  it('finds skills by description match', () => {
    const results = searchSkills(mockIndex, 'landing pages');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name).toBe('copywriting');
  });
  it('finds skills by tag match', () => {
    const results = searchSkills(mockIndex, 'marketing');
    expect(results.length).toBe(2);
  });
  it('returns empty array for no matches', () => {
    expect(searchSkills(mockIndex, 'xyznonexistent')).toEqual([]);
  });
  it('limits results to 10', () => {
    const bigIndex = { skills: Array.from({ length: 50 }, (_, i) => ({ name: `skill-${i}`, description: 'match all', path: `s/${i}`, tags: ['all'] })) };
    expect(searchSkills(bigIndex, 'match').length).toBe(10);
  });
});
