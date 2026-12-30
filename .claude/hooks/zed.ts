// Opens the current task folder (the worktree, if any) in Zed, with its task files.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import * as g from './lib.ts';

const root = g.repoRoot(process.cwd());
const state = g.loadState(root);
const files = state
  ? ['PLAN.md', 'RAPPORT.md', 'SUMMARY.md'].map((f) => join(root, state.dir, f)).filter((f) => existsSync(f))
  : [];

const opened = ['zed', 'zeditor', '/Applications/Zed.app/Contents/MacOS/cli'].some((bin) =>
  spawnSync(bin, [root, ...files], { stdio: 'ignore', shell: process.platform === 'win32' }).status === 0);
console.log(opened
  ? `Opened ${root} (branch ${g.currentBranch(root)}) in Zed.`
  : 'Zed CLI not found. In Zed, run the "cli: install cli binary" action.');
console.log(`Run it: "npm run task:start" in ${root}`);
