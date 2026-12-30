// Writes the factual half of SUMMARY.md: sync status, changed files, tests, coverage.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as g from './lib.ts';

const root = g.repoRoot(process.cwd());
const state = g.loadState(root);
if (!state) {
  console.error('Not on a task branch.');
  process.exit(1);
}

const target = g.baseRef(root, state.base);
const [behind = 0, ahead = 0] = g.git(root, 'rev-list', '--left-right', '--count', `${target}...HEAD`).split(/\s+/).map(Number);
const mergeBase = g.git(root, 'merge-base', target, 'HEAD');

// Working tree against the merge base, so uncommitted work is included.
const lines = (text: string) => text.split('\n').filter(Boolean);
const changes: [status: string, file: string][] = [
  ...lines(g.git(root, 'diff', '--name-status', '--no-renames', mergeBase))
    .map((line): [string, string] => { const [s = '', f = ''] = line.split('\t'); return [s, f]; }),
  ...lines(g.git(root, 'ls-files', '--others', '--exclude-standard')).map((f): [string, string] => ['A', f]),
].filter(([, f]) => !f.startsWith(`${state.dir}/`));
const labels: Record<string, string> = { A: 'added', M: 'edited', D: 'deleted' };
const isTest = (file: string) => file.startsWith('tests/') || /\.(test|spec)\.[cm]?ts$/.test(file);

const run = spawnSync(process.execPath, [join(root, '.claude/hooks/dev.ts'), 'coverage'],
  { cwd: root, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
const output = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim();
const coverage = /start of coverage report\n([\s\S]*?)\n.*end of coverage report/.exec(output)?.[1];
const log = output.replace(/.*start of coverage report[\s\S]*end of coverage report.*/, '')
  .trim().split('\n').slice(-40).join('\n');
const fence = (text: string) => `\`\`\`text\n${text.replaceAll('```', "'''")}\n\`\`\``;

// Keep the reasons already written for files that are still listed.
const file = join(root, state.dir, 'SUMMARY.md');
const reasons = new Map<string, string>();
if (existsSync(file)) {
  for (const m of readFileSync(file, 'utf8').matchAll(/^\| (?:added|edited|deleted) \| `(.+?)` \| (.*) \|$/gm))
    reasons.set(m[1] ?? '', m[2] ?? 'TODO');
}
const table = (rows: typeof changes) => rows.length
  ? '| Change | File | Why |\n|---|---|---|\n' +
    rows.map(([s, f]) => `| ${labels[s] ?? s} | \`${f}\` | ${reasons.get(f) ?? 'TODO'} |`).join('\n')
  : 'None.';

writeFileSync(file, `# Summary: ${state.branch}

## Sync with \`${state.base}\`

${behind === 0 ? 'In sync' : 'NOT in sync'}: ${ahead} commit(s) ahead, ${behind} behind \`${target}\`.

## Files

${table(changes.filter(([, f]) => !isTest(f)))}

## Tests added, edited or deleted

${table(changes.filter(([, f]) => isTest(f)))}

## Test results

${run.status === 0 ? 'PASSED' : `FAILED (exit ${run.status})`}

${fence(log)}

## Coverage

${coverage ? fence(coverage) : 'Not available.'}
`);
console.log(`Wrote ${state.dir}/SUMMARY.md. Tests ${run.status === 0 ? 'passed' : 'FAILED'}.`);
