import { Octokit } from '@octokit/rest';

/**
 * Build the commit message for a skill import.
 */
export function buildCommitMessage(skillName, sourceRepo) {
  return `feat: add skill ${skillName} from ${sourceRepo}`;
}

/**
 * Build the file path in the skills repo: skills/<category>/<name>.md
 */
export function buildFilePath(skillName, category) {
  return `skills/${category}/${skillName}.md`;
}

/**
 * Check if a file already exists in the repo. Returns the file SHA if it does, null otherwise.
 */
export async function checkFileExists(octokit, owner, repo, path, branch) {
  try {
    const { data } = await octokit.rest.repos.getContent({
      owner,
      repo,
      path,
      ref: branch
    });
    return data.sha;
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

/**
 * Create or update a file in the GitHub repo.
 * Returns the URL of the created/updated file.
 */
export async function commitSkillFile({
  token,
  owner,
  repo,
  branch,
  filePath,
  content,
  commitMessage,
  existingSha
}) {
  const octokit = new Octokit({ auth: token });

  const params = {
    owner,
    repo,
    path: filePath,
    message: commitMessage,
    content: Buffer.from(content).toString('base64'),
    branch
  };

  if (existingSha) {
    params.sha = existingSha;
  }

  const { data } = await octokit.rest.repos.createOrUpdateFileContents(params);

  return data.content.html_url;
}

/**
 * Full commit workflow: check existence, commit, return URL.
 */
export async function publishSkill({
  token,
  owner,
  repo,
  branch,
  skillName,
  category,
  content,
  sourceRepo
}) {
  const octokit = new Octokit({ auth: token });
  const filePath = buildFilePath(skillName, category);
  const existingSha = await checkFileExists(octokit, owner, repo, filePath, branch);
  const commitMessage = buildCommitMessage(skillName, sourceRepo);

  const url = await commitSkillFile({
    token,
    owner,
    repo,
    branch,
    filePath,
    content,
    commitMessage,
    existingSha
  });

  return { url, filePath, updated: !!existingSha };
}

// --- Helpers for env-based operations ---

function getOctokit() {
  return new Octokit({ auth: process.env.GITHUB_TOKEN });
}

function getRepoParams() {
  return {
    owner: process.env.SKILLS_REPO_OWNER,
    repo: process.env.SKILLS_REPO_NAME,
    branch: process.env.SKILLS_DEFAULT_BRANCH || 'main'
  };
}

export async function listCategories() {
  const octokit = getOctokit();
  const { owner, repo, branch } = getRepoParams();
  const { data: tree } = await octokit.rest.git.getTree({ owner, repo, tree_sha: branch, recursive: 'true' });
  const categories = new Set();
  for (const item of tree.tree) {
    if (item.path.startsWith('skills/') && item.path.split('/').length >= 2) {
      const category = item.path.split('/')[1];
      if (category) categories.add(category);
    }
  }
  return [...categories].sort();
}

export async function listSkillsByCategory() {
  const octokit = getOctokit();
  const { owner, repo, branch } = getRepoParams();
  const { data: tree } = await octokit.rest.git.getTree({ owner, repo, tree_sha: branch, recursive: 'true' });
  const result = {};
  const mdFiles = tree.tree.filter(i => i.type === 'blob' && i.path.startsWith('skills/') && i.path.endsWith('.md'));
  for (const file of mdFiles) {
    const parts = file.path.split('/');
    if (parts.length < 3) continue;
    const category = parts[1];
    const fileName = parts.slice(2).join('/');
    if (!result[category]) result[category] = [];
    const { data } = await octokit.rest.repos.getContent({ owner, repo, path: file.path, ref: branch });
    const content = Buffer.from(data.content, 'base64').toString('utf-8');
    const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
    let meta = {};
    if (fmMatch) {
      for (const line of fmMatch[1].split('\n')) {
        const idx = line.indexOf(':');
        if (idx === -1) continue;
        meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
      }
    }
    result[category].push({
      fileName, path: file.path,
      name: meta.name || fileName.replace('.md', ''),
      description: meta.description || '', added: meta.added || '', source: meta.source || ''
    });
  }
  return result;
}

export async function createCategory(name) {
  const octokit = getOctokit();
  const { owner, repo, branch } = getRepoParams();
  await octokit.rest.repos.createOrUpdateFileContents({
    owner, repo, path: `skills/${name}/.gitkeep`,
    message: `chore: create category ${name}`,
    content: Buffer.from('').toString('base64'), branch
  });
  return { created: true };
}

export async function deleteCategory(name) {
  const octokit = getOctokit();
  const { owner, repo, branch } = getRepoParams();
  const { data: tree } = await octokit.rest.git.getTree({ owner, repo, tree_sha: branch, recursive: 'true' });
  const skillFiles = tree.tree.filter(i => i.type === 'blob' && i.path.startsWith(`skills/${name}/`) && i.path.endsWith('.md'));
  if (skillFiles.length > 0) return { error: 'has_skills', count: skillFiles.length };
  const gitkeepPath = `skills/${name}/.gitkeep`;
  const sha = await checkFileExists(octokit, owner, repo, gitkeepPath, branch);
  if (sha) {
    await octokit.rest.repos.deleteFile({ owner, repo, path: gitkeepPath, message: `chore: delete category ${name}`, sha, branch });
  }
  return { deleted: true };
}

export async function renameCategory(oldName, newName) {
  const octokit = getOctokit();
  const { owner, repo, branch } = getRepoParams();
  const { data: tree } = await octokit.rest.git.getTree({ owner, repo, tree_sha: branch, recursive: 'true' });
  const files = tree.tree.filter(i => i.type === 'blob' && i.path.startsWith(`skills/${oldName}/`));
  let moved = 0;
  for (const file of files) {
    const newPath = file.path.replace(`skills/${oldName}/`, `skills/${newName}/`);
    const { data } = await octokit.rest.repos.getContent({ owner, repo, path: file.path, ref: branch });
    let content = Buffer.from(data.content, 'base64').toString('utf-8');
    if (file.path.endsWith('.md')) content = content.replace(/^(category:\s*).*$/m, `$1${newName}`);
    await octokit.rest.repos.createOrUpdateFileContents({ owner, repo, path: newPath, message: `chore: move ${file.path} to ${newPath}`, content: Buffer.from(content).toString('base64'), branch });
    await octokit.rest.repos.deleteFile({ owner, repo, path: file.path, message: `chore: remove old ${file.path}`, sha: data.sha, branch });
    moved++;
  }
  return { renamed: true, movedSkills: moved };
}

export async function moveSkill(skillFileName, fromCategory, toCategory) {
  const octokit = getOctokit();
  const { owner, repo, branch } = getRepoParams();
  const oldPath = `skills/${fromCategory}/${skillFileName}`;
  const newPath = `skills/${toCategory}/${skillFileName}`;
  const { data } = await octokit.rest.repos.getContent({ owner, repo, path: oldPath, ref: branch });
  let content = Buffer.from(data.content, 'base64').toString('utf-8');
  content = content.replace(/^(category:\s*).*$/m, `$1${toCategory}`);
  await octokit.rest.repos.createOrUpdateFileContents({ owner, repo, path: newPath, message: `chore: move skill ${skillFileName} from ${fromCategory} to ${toCategory}`, content: Buffer.from(content).toString('base64'), branch });
  await octokit.rest.repos.deleteFile({ owner, repo, path: oldPath, message: `chore: remove ${oldPath} after move`, sha: data.sha, branch });
  return { moved: true, newPath };
}
