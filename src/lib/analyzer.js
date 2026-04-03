/**
 * Parse YAML-like frontmatter from a markdown string.
 * Returns an object with the frontmatter fields, or empty object.
 */
function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};

  const fields = {};
  for (const line of match[1].split('\n')) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const value = line.slice(colonIdx + 1).trim();
    fields[key] = value;
  }
  return fields;
}

/**
 * Extract sections from markdown by ## headings.
 * Returns a Map of lowercased heading -> content string.
 */
function extractSections(content) {
  const withoutFrontmatter = content.replace(/^---\n[\s\S]*?\n---\n*/, '');
  const sections = new Map();
  const parts = withoutFrontmatter.split(/^## /m);

  for (const part of parts.slice(1)) {
    const newlineIdx = part.indexOf('\n');
    if (newlineIdx === -1) continue;
    const heading = part.slice(0, newlineIdx).trim().toLowerCase();
    const body = part.slice(newlineIdx + 1).trim();
    sections.set(heading, body);
  }

  return sections;
}

/**
 * Extract the first H1 heading from markdown content.
 */
function extractH1(content) {
  const match = content.match(/^# (.+)$/m);
  return match ? match[1].trim() : null;
}

/**
 * Convert a display name to a slug: "My Cool Skill" -> "my-cool-skill"
 */
function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Extract bullet points from a markdown section.
 */
function extractBullets(sectionContent) {
  return sectionContent
    .split('\n')
    .filter(line => /^\s*[-*]\s+/.test(line))
    .map(line => line.replace(/^\s*[-*]\s+/, '').trim());
}

const TRIGGER_HEADINGS = [
  'when to use', 'triggers', 'when to use this',
  'activation', 'cuándo usarla', 'cuando usarla'
];

const INSTRUCTION_HEADINGS = [
  'instructions', 'instrucciones', 'how to use',
  'usage', 'implementation', 'rules'
];

const EXAMPLE_HEADINGS = [
  'examples', 'ejemplos', 'example', 'uso'
];

const DESCRIPTION_HEADINGS = [
  'description', 'descripción', 'overview',
  'purpose', 'propósito', 'about'
];

function findSection(sections, candidateHeadings) {
  for (const heading of candidateHeadings) {
    if (sections.has(heading)) return sections.get(heading);
  }
  return null;
}

/**
 * Analyze a skill markdown file and extract structured metadata.
 */
export function analyzeSkill(content) {
  const frontmatter = parseFrontmatter(content);
  const sections = extractSections(content);
  const h1 = extractH1(content);

  const displayName = frontmatter.name || h1 || 'unknown-skill';
  const name = frontmatter.name || slugify(displayName);

  let description = frontmatter.description || null;
  if (!description) {
    const descSection = findSection(sections, DESCRIPTION_HEADINGS);
    if (descSection) {
      description = descSection.split('\n')[0].trim();
    }
  }
  if (!description) {
    const withoutFrontmatter = content.replace(/^---\n[\s\S]*?\n---\n*/, '');
    const afterH1 = withoutFrontmatter.replace(/^# .+\n+/, '');
    const firstParagraph = afterH1.split('\n\n')[0]?.trim();
    if (firstParagraph && !firstParagraph.startsWith('#')) {
      description = firstParagraph;
    }
  }
  description = description || '';

  const triggerSection = findSection(sections, TRIGGER_HEADINGS);
  const triggers = triggerSection ? extractBullets(triggerSection) : [];
  if (triggers.length === 0 && triggerSection) {
    triggers.push(...triggerSection.split('\n').filter(l => l.trim()));
  }

  const instructionSection = findSection(sections, INSTRUCTION_HEADINGS);
  const instructions = instructionSection || '';

  const exampleSection = findSection(sections, EXAMPLE_HEADINGS);
  const examples = exampleSection || '';

  const body = content.replace(/^---\n[\s\S]*?\n---\n*/, '').trim();

  return {
    name,
    displayName: frontmatter.name ? displayName : h1 || displayName,
    description,
    triggers,
    instructions,
    examples,
    body,
    frontmatter
  };
}
