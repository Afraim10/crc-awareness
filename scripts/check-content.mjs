import { readFile } from 'node:fs/promises';
import { prepareContent } from './content.mjs';

// An optional external path allows an editorial file to be checked before intake.
let input;
try {
  input = JSON.parse(await readFile(process.argv[2] ?? new URL('../content.json', import.meta.url), 'utf8'));
} catch {
  console.error('Content file unreadable or not valid JSON.');
  process.exit(1);
}

try {
  const notes = [];
  const { sections } = prepareContent(input, message => notes.push(message));
  const visible = Object.values(sections).flat().filter(row => !row.todo).length;
  for (const message of notes) console.log(message);
  console.log(`Publishable entries: ${visible}; TODOs: ${notes.length}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
