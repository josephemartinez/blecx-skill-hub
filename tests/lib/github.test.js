import { describe, it, expect } from 'vitest';
import { buildCommitMessage, buildFilePath } from '../../src/lib/github.js';

describe('buildCommitMessage', () => {
  it('generates conventional commit', () => { expect(buildCommitMessage('pdf', 'u/r')).toBe('feat: add skill pdf from u/r'); });
});
describe('buildFilePath', () => {
  it('builds path with category', () => { expect(buildFilePath('pdf', 'global')).toBe('skills/global/pdf.md'); });
});
