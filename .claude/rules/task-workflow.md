# Task workflow

Applies to every message that asks for a change. The hooks have already created the
branch and rebased it. The task folder is given in the message context.

1. **Plan.** Fill every TODO in `PLAN.md`: scope and context (files read, what is out of
   scope), numbered steps as checkboxes, and the tests to write. Later messages have their
   own `## Iteration N` section; fill that one.
2. **Run the plan.** Do the steps in order and tick each box. Write or update tests with the code.
   If the plan turns out wrong, change `PLAN.md` and say why.
3. **RAPPORT.md.** Add a `## Iteration N` section: the result of each step (done, failed,
   skipped), decisions taken, and what is left.
4. **SUMMARY.md.** Run `node .claude/hooks/summary.ts`, then replace every `TODO` in its
   "Why" columns. Never edit the sync, test result or coverage sections by hand.

If tests fail, fix the cause or report the failure. Do not delete, skip or weaken a test to
get a pass. Do not commit, rebase, switch branches or push: the hooks handle git, and
pushing is the user's decision.

For a question that needs no change, answer it, note it in one line in `RAPPORT.md`, replace
the new TODO in `PLAN.md` with "Question only", and still run step 4.
