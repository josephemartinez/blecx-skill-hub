/**
 * Generate the final skill markdown file from structured input.
 */
export function generateSkillFile({
  name,
  displayName,
  description,
  category,
  scope,
  sourceUrl,
  triggers,
  instructions,
  personalNotes,
  addedDate
}) {
  const lines = [];

  // Frontmatter
  lines.push('---');
  lines.push(`name: ${name}`);
  lines.push(`category: ${category}`);
  lines.push(`scope: ${scope}`);
  lines.push(`source: ${sourceUrl}`);
  lines.push(`added: ${addedDate}`);
  lines.push('---');
  lines.push('');

  // Title
  lines.push(`# ${displayName}`);
  lines.push('');

  // Description
  lines.push('## Descripcion');
  lines.push(description);
  lines.push('');

  // Triggers
  lines.push('## Cuando usarla');
  for (const trigger of triggers) {
    lines.push(`- ${trigger}`);
  }
  lines.push('');

  // Instructions
  lines.push('## Instrucciones');
  lines.push(instructions);
  lines.push('');

  // Personal notes (only if provided)
  if (personalNotes && personalNotes.trim()) {
    lines.push('## Notas personales');
    lines.push(personalNotes);
    lines.push('');
  }

  // Source
  lines.push('## Fuente original');
  lines.push(sourceUrl);
  lines.push('');

  return lines.join('\n');
}
