// Git and task-state helpers. Run directly by Node (type stripping): no build, no node_modules.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/** Branch to rebase onto. Empty: whatever the main checkout is on when the task starts. */
export const BASE: string = '';
export const BRANCH_PREFIX = 'claude/';
export const TASKS_DIR = 'docs/tasks';

export interface TaskState {
  branch: string;
  base: string;
  dir: string;
  iteration: number;
  pending?: boolean;
  startedAt?: number;
}

export interface HookInput {
  cwd: string;
  session_id: string;
  prompt?: string;
  stop_hook_active?: boolean;
}

export const readInput = (): HookInput => JSON.parse(readFileSync(0, 'utf8')) as HookInput;
export const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const git = (cwd: string, ...args: string[]): string =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

export const tryGit = (cwd: string, ...args: string[]): { ok: boolean; out: string; err: string } => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() };
};

export const repoRoot = (cwd: string): string => git(cwd, 'rev-parse', '--show-toplevel');
const gitDir = (cwd: string): string => resolve(cwd, git(cwd, 'rev-parse', '--git-common-dir'));
export const mainRoot = (cwd: string): string => dirname(gitDir(cwd));
export const currentBranch = (cwd: string): string => tryGit(cwd, 'branch', '--show-current').out;

const stateFile = (cwd: string, branch: string): string =>
  join(gitDir(cwd), 'claude-tasks', `${branch.replaceAll('/', '__')}.json`);

export const loadState = (cwd: string, branch = currentBranch(cwd)): TaskState | null => {
  const file = stateFile(cwd, branch);
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as TaskState) : null;
};

export const saveState = (cwd: string, state: TaskState): void => {
  const file = stateFile(cwd, state.branch);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(state, null, 2));
};

/** The ref to rebase onto: the freshest version of the base branch. */
export function baseRef(cwd: string, base: string): string {
  if (!tryGit(cwd, 'remote', 'get-url', 'origin').ok) return base;
  const fetch = tryGit(cwd, 'fetch', 'origin', base);
  const remote = `origin/${base}`;
  if (!tryGit(cwd, 'rev-parse', '--verify', '-q', remote).ok) return base; // never pushed
  if (!fetch.ok) throw new Error(`git fetch origin ${base} failed:\n${fetch.err}`);
  if (!tryGit(cwd, 'rev-parse', '--verify', '-q', `refs/heads/${base}`).ok) return remote;
  const isAncestor = (a: string, b: string) => tryGit(cwd, 'merge-base', '--is-ancestor', a, b).ok;
  if (isAncestor(base, remote)) return remote;
  if (isAncestor(remote, base)) return base;
  throw new Error(`"${base}" and "${remote}" have diverged. Reconcile them first.`);
}

export function commitAll(cwd: string, subject: string): void {
  if (!git(cwd, 'status', '--porcelain')) return;
  git(cwd, 'add', '-A');
  const r = tryGit(cwd, 'commit', '-m', subject);
  if (!r.ok) throw new Error(`git commit failed:\n${r.err || r.out}`);
}
