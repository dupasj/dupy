# Claude task workflow

One branch per conversation, a rebase before each message, then PLAN.md, RAPPORT.md and SUMMARY.md.
Needs Node 22.18 or later (runs the TypeScript hooks directly).

| Command | What it does |
|---|---|
| `npm run task` | New conversation in its own worktree and branch |
| `/zed` (inside Claude) | Open that branch and its task files in Zed |
| `npm run task:start` / `task:stop` / `task:logs` | Watch container (`.dockers/compose.watch.yml`) |
| `npm run task:build` | Production image (`.dockers/compose.prod.yml`) |
| `npm test` / `npm run test:coverage` | Tests, on your machine |

Run `task:*` inside `.claude/worktrees/<name>/` to use that branch's code.
Run `claude` once in the project and accept the trust dialog first.

## Each message

1. Leftover changes are committed as `wip(claude)` (`git add -A`: keep secrets ignored).
2. The branch is rebased onto the branch it came from. On failure it is aborted and the message is blocked.
3. Claude plans, runs the plan and writes the reports in `docs/tasks/<name>/`.
4. The turn is committed. Nothing is pushed.

Coverage lists only the source files the tests load.
To change the base branch, set `BASE` in `hooks/lib.ts`.
