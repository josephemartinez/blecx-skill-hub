import { parseGitHubUrl, fetchSkillContent, discoverSkillFile, listSkillFiles } from '../../../../lib/fetcher.js';
import { analyzeSkill } from '../../../../lib/analyzer.js';

export async function POST(request) {
  try {
    const { url } = await request.json();
    if (!url) return Response.json({ error: 'url required' }, { status: 400 });
    const parsed = parseGitHubUrl(url);
    let rawContent;
    if (parsed.filePath) {
      rawContent = await fetchSkillContent(url);
    } else {
      const token = process.env.GITHUB_TOKEN;
      const skillFiles = await listSkillFiles(parsed.owner, parsed.repo, token);
      if (skillFiles.length === 0) {
        const file = await discoverSkillFile(parsed.owner, parsed.repo, token);
        const rawUrl = `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repo}/HEAD/${file}`;
        rawContent = await (await fetch(rawUrl)).text();
      } else if (skillFiles.length === 1) {
        const rawUrl = `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repo}/HEAD/${skillFiles[0]}`;
        rawContent = await (await fetch(rawUrl)).text();
      } else {
        return Response.json({ multipleFiles: skillFiles });
      }
    }
    const analyzed = analyzeSkill(rawContent);
    return Response.json(analyzed);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
