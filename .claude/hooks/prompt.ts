// UserPromptSubmit: create the task branch, rebase it, record the request in PLAN.md.
// Exit 2 blocks the message and shows stderr to you.
import { existsSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import * as g from './lib.ts';

const input = g.readInput();
const prompt = (input.prompt ?? '').replace(/<\/?pasted_content[^>]*>/g, '').trim();
if (prompt.startsWith('/')) process.exit(0); // slash commands are not tasks

function block(reason: string): never {
  console.error(`[task] ${reason}`);
  process.exit(2);
}

function createTask(root: string, branch: string): g.TaskState {
  const inWorktree = root !== g.mainRoot(root);
  if (!inWorktree && g.git(root, 'status', '--porcelain'))
    block('Uncommitted changes. Commit or stash them, or start with `npm run task`.');
  const base = g.BASE || g.currentBranch(g.mainRoot(root));
  if (!base) block('Cannot tell the base branch. Set BASE in .claude/hooks/lib.ts.');
  const slug = (prompt.split('\n')[0] ?? '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 40).replace(/-+$/, '') || 'task';
  const name = `${g.BRANCH_PREFIX}${slug}-${input.session_id.slice(0, 6)}`;
  // --worktree already made a throwaway branch: rename it. Otherwise create one.
  if (inWorktree && branch.startsWith('worktree-')) g.git(root, 'branch', '-m', name);
  else g.git(root, 'switch', '-c', name);
  const state = { branch: name, base, dir: `${g.TASKS_DIR}/${name.slice(g.BRANCH_PREFIX.length)}`, iteration: 0 };
  g.saveState(root, state);
  return state;
}

try {
  const root = g.repoRoot(input.cwd);
  const branch = g.currentBranch(root);
  if (!branch) block('Detached HEAD. Check out a branch first.');
  const state = g.loadState(root, branch) ?? createTask(root, branch);

  // Keep leftover work (yours or an interrupted turn), then rebase.
  g.commitAll(root, `wip(claude): before iteration ${state.iteration + 1}`);
  const target = g.baseRef(root, state.base);
  const rebase = g.tryGit(root, 'rebase', target);
  if (!rebase.ok) {
    const files = g.tryGit(root, 'diff', '--name-only', '--diff-filter=U').out;
    g.tryGit(root, 'rebase', '--abort');
    block(`Rebase of ${state.branch} onto ${target} failed and was aborted. Nothing was run.\n` +
      (files ? `Conflicting files:\n${files}` : rebase.err));
  }

  state.iteration += 1;
  state.pending = true;
  state.startedAt = Date.now();
  g.saveState(root, state);

  const dir = join(root, state.dir);
  const plan = join(dir, 'PLAN.md');
  mkdirSync(dir, { recursive: true });
  const quoted = prompt.split('\n').map((line) => `> ${line}`).join('\n');
  if (!existsSync(plan)) {
    writeFileSync(plan, `# ${state.branch}\n\nBase branch: \`${state.base}\`\n\n## Description\n\n${quoted}\n\n` +
      `## Scope and context\n\nTODO\n\n## Steps\n\nTODO\n\n## Tests\n\nTODO\n`);
  } else {
    appendFileSync(plan, `\n## Iteration ${state.iteration}\n\n${quoted}\n\nTODO: steps and tests\n`);
  }

  console.log(JSON.stringify({ hookSpecificOutput: {
    hookEventName: 'UserPromptSubmit',
    additionalContext: `Task branch ${state.branch} was rebased onto ${target}. This is iteration ${state.iteration}. ` +
      `Task folder: ${state.dir}. The task workflow in .claude/rules/task-workflow.md applies to this message.`,
  } }));
} catch (error) {
  block(g.message(error));
}
