import { describe, it, expect } from 'vitest';
import { generateSkillFile } from '../../src/lib/generator.js';

const base = { name: 'test', displayName: 'Test', description: 'A test', category: 'global', scope: 'global', sourceUrl: 'https://github.com/u/r', triggers: ['t1'], instructions: 'Do stuff', personalNotes: '', addedDate: '2026-04-03' };

describe('generateSkillFile', () => {
  it('generates frontmatter', () => { const r = generateSkillFile(base); expect(r).toContain('name: test'); expect(r).toContain('category: global'); });
  it('omits personal notes when empty', () => { expect(generateSkillFile(base)).not.toContain('## Notas personales'); });
  it('includes notes when provided', () => { expect(generateSkillFile({...base, personalNotes: 'hello'})).toContain('## Notas personales'); });
});
