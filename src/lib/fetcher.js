/**
 * Parse a GitHub URL into its components.
 * Supports: repo URLs, blob URLs, raw.githubusercontent URLs.
 */
export function parseGitHubUrl(url) {
  const rawMatch = url.match(
    /^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/
  );
  if (rawMatch) {
    return {
      owner: rawMatch[1],
      repo: rawMatch[2],
      branch: rawMatch[3],
      filePath: rawMatch[4]
    };
  }

  const blobMatch = url.match(
    /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/
  );
  if (blobMatch) {
    return {
      owner: blobMatch[1],
      repo: blobMatch[2],
      branch: blobMatch[3],
      filePath: blobMatch[4]
    };
  }

  const repoMatch = url.match(
    /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/?$/
  );
  if (repoMatch) {
    return {
      owner: repoMatch[1],
      repo: repoMatch[2],
      branch: null,
      filePath: null
    };
  }

  throw new Error(`Unsupported GitHub URL format: ${url}`);
}

/**
 * Convert a GitHub URL to a raw.githubusercontent.com URL.
 * Returns null if the URL points to a repo root (needs file discovery).
 */
export function normalizeToRawUrl(url) {
  const parsed = parseGitHubUrl(url);
  if (!parsed.filePath) return null;
  return `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repo}/${parsed.branch}/${parsed.filePath}`;
}

/**
 * Discover the best skill .md file in a repository using GitHub API.
 * Priority: SKILL.md > file with "skill" in name > README.md
 */
export async function discoverSkillFile(owner, repo, token) {
  const { Octokit } = await import('@octokit/rest');
  const octokit = new Octokit({ auth: token });

  const { data: tree } = await octokit.rest.git.getTree({
    owner,
    repo,
    tree_sha: 'HEAD',
    recursive: 'true'
  });

  const mdFiles = tree.tree
    .filter(item => item.type === 'blob' && item.path.endsWith('.md'))
    .map(item => item.path);

  const skill = mdFiles.find(f => f.toUpperCase() === 'SKILL.MD');
  if (skill) return skill;

  const withSkillName = mdFiles.find(f => f.toLowerCase().includes('skill'));
  if (withSkillName) return withSkillName;

  const readme = mdFiles.find(f => f.toUpperCase() === 'README.MD');
  if (readme) return readme;

  if (mdFiles.length > 0) return mdFiles[0];

  throw new Error('No .md files found in the repository');
}

/**
 * List all .md files in a /skills/ directory if present.
 */
export async function listSkillFiles(owner, repo, token) {
  const { Octokit } = await import('@octokit/rest');
  const octokit = new Octokit({ auth: token });

  const { data: tree } = await octokit.rest.git.getTree({
    owner,
    repo,
    tree_sha: 'HEAD',
    recursive: 'true'
  });

  return tree.tree
    .filter(item =>
      item.type === 'blob' &&
      item.path.endsWith('.md') &&
      item.path.toLowerCase().startsWith('skills/')
    )
    .map(item => item.path);
}

/**
 * Fetch the raw content of a markdown file from GitHub.
 */
export async function fetchSkillContent(url) {
  const rawUrl = normalizeToRawUrl(url);
  if (!rawUrl) {
    throw new Error('Cannot fetch repo-only URL directly. Use discoverSkillFile first.');
  }

  const response = await fetch(rawUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${rawUrl}: ${response.status} ${response.statusText}`);
  }

  return response.text();
}
