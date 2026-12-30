// Stop: check the reports exist and are filled in, then commit the turn.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as g from './lib.ts';

const input = g.readInput();
try {
  const root = g.repoRoot(input.cwd);
  const state = g.loadState(root);
  if (!state?.pending) process.exit(0);

  const problems: string[] = [];
  for (const name of ['PLAN.md', 'RAPPORT.md', 'SUMMARY.md']) {
    const file = join(root, state.dir, name);
    if (!existsSync(file)) problems.push(`${name} is missing.`);
    else if (name !== 'PLAN.md' && statSync(file).mtimeMs < (state.startedAt ?? 0)) problems.push(`${name} was not updated this turn.`);
    else if (/^TODO\b|\| TODO \|$/m.test(readFileSync(file, 'utf8'))) problems.push(`${name} still has TODO entries.`);
  }
  // Ask once. A second stop goes through, so a question to you never loops.
  if (problems.length && !input.stop_hook_active) {
    console.error(`Workflow incomplete in ${state.dir}:\n- ${problems.join('\n- ')}`);
    process.exit(2);
  }
  g.commitAll(root, `claude: iteration ${state.iteration}`);
  g.saveState(root, { ...state, pending: false });
  if (problems.length) console.log(JSON.stringify({ systemMessage: `[task] Incomplete: ${problems.join(' ')}` }));
} catch (error) {
  if (!input.stop_hook_active) {
    console.error(g.message(error));
    process.exit(2);
  }
  console.log(JSON.stringify({ systemMessage: `[task] ${g.message(error)}` }));
}
