// start / stop / logs / build use the Docker setups in .dockers; test and coverage run on the host.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import * as g from './lib.ts';

const root = g.repoRoot(process.cwd());
// One compose project per worktree, so parallel tasks don't stop each other.
const project = root === g.mainRoot(root) ? 'dupy'
  : `dupy-${basename(root).toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`;
const env = { ...process.env, COMPOSE_PROJECT_NAME: project };

function run(bin: string, args: string[]): void {
  const r = spawnSync(bin, args, { cwd: root, env, stdio: 'inherit', shell: process.platform === 'win32' && bin === 'npm' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
const compose = (mode: 'watch' | 'prod', ...args: string[]) =>
  run('docker', ['compose', '-f', `.dockers/compose.${mode}.yml`, ...args]);
const npm = (script: string) => {
  if (!existsSync(join(root, 'node_modules'))) run('npm', ['ci']); // fresh worktree
  run('npm', ['run', script]);
};

const actions: Record<string, () => void> = {
  start: () => compose('watch', 'up', '--build'),
  stop: () => compose('watch', 'down'),
  logs: () => compose('watch', 'logs', '-f'),
  build: () => compose('prod', 'build'),
  test: () => npm('test'),
  coverage: () => npm('test:coverage'),
};

const action = actions[process.argv[2] ?? ''];
if (!action) {
  console.error(`Usage: dev.ts ${Object.keys(actions).join('|')}`);
  process.exit(1);
}
action();
