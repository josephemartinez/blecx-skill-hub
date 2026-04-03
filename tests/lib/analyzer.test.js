import { describe, it, expect } from 'vitest';
import { analyzeSkill } from '../../src/lib/analyzer.js';

const sample = '---\nname: pdf-creator\ndescription: Create PDFs\n---\n\n# PDF Creator\n\n## Overview\nUse for PDFs.\n\n## When to Use\n- User asks to create a PDF\n- User wants to merge PDFs\n\n## Instructions\n1. Use pdf-lib\n';

describe('analyzeSkill', () => {
  it('extracts name from frontmatter', () => { expect(analyzeSkill(sample).name).toBe('pdf-creator'); });
  it('extracts description', () => { expect(analyzeSkill(sample).description).toBe('Create PDFs'); });
  it('extracts triggers', () => { expect(analyzeSkill(sample).triggers).toContain('User asks to create a PDF'); });
  it('falls back to H1 slug', () => { expect(analyzeSkill('# My Cool Skill\n\n## Description\nDoes things.\n').name).toBe('my-cool-skill'); });
});
