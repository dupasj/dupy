# dupy

A Zod-like TypeScript schema validation library, written from scratch. Schemas parse unknown input at runtime, and their static types are inferred from the same definition.

## Commands

- `npm test`: all tests (Node's built-in runner through `tsx`)
- `node --import tsx --test tests/<name>.test.ts`: one test file
- `npm run typecheck`: type-checks `src` and `tests`, including type-level tests
- `npm run prod:build`: compiles `src` to `dist` (does not clean first)
- `npm run clean`: deletes all untracked and ignored files, including `node_modules`, `dist` and `.env`
- `npm run prod:clean`: deletes everything except `dist`, `node_modules`, `package.json` and `package-lock.json`, **including sources and `.git`**
- `npm run dev`: runs `src/index.ts` in watch mode

There is no linter configured.

## Layout

- `src/`: library source; `src/index.ts` is the public entry point
- `tests/`: `*.test.ts` files; `type-assertions.ts` has `Expect` and `Equal` for type-level tests
- `dist/`: build output, never edit
- `.dockers/`: watch and production Docker setups

## Rules

- Do not add the real `zod` package as a runtime dependency. This project reimplements it.
- Avoid `any` in public types. Use `unknown` for unvalidated input.
- Relative imports need the `.js` extension (`module: nodenext`).
- Test both runtime behavior and inferred types when changing a schema.

## Subagents

- `type-reviewer`: use after changing generics, inference or the public API
- `test-writer`: use to add or extend tests

## Skills

`.claude/skills` comes from agentic-awesome-skills v23.6.0. Skill examples may use Jest, Vitest or Zod 3; the commands and rules in this file take precedence.
