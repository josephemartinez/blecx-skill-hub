import { describe, it, expect } from 'vitest';
import { normalizeToRawUrl, parseGitHubUrl } from '../../src/lib/fetcher.js';

describe('parseGitHubUrl', () => {
  it('parses a repo URL', () => {
    expect(parseGitHubUrl('https://github.com/anthropics/claude-code')).toEqual({ owner: 'anthropics', repo: 'claude-code', filePath: null, branch: null });
  });
  it('parses a blob URL', () => {
    expect(parseGitHubUrl('https://github.com/user/repo/blob/main/skills/pptx.md')).toEqual({ owner: 'user', repo: 'repo', filePath: 'skills/pptx.md', branch: 'main' });
  });
  it('parses a raw URL', () => {
    expect(parseGitHubUrl('https://raw.githubusercontent.com/user/repo/main/skills/pptx.md')).toEqual({ owner: 'user', repo: 'repo', filePath: 'skills/pptx.md', branch: 'main' });
  });
});

describe('normalizeToRawUrl', () => {
  it('converts blob to raw', () => {
    expect(normalizeToRawUrl('https://github.com/user/repo/blob/main/skills/pptx.md')).toBe('https://raw.githubusercontent.com/user/repo/main/skills/pptx.md');
  });
  it('returns null for repo-only', () => {
    expect(normalizeToRawUrl('https://github.com/user/repo')).toBeNull();
  });
});
