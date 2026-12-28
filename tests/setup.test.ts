import assert from "node:assert/strict";
import { test } from "node:test";
import type { Equal, Expect } from "./type-assertions.js";

// Proves the runner and the type assertions work. Delete once real tests exist.
const parsed = { name: "Ada" };

export type InfersName = Expect<Equal<typeof parsed, { name: string }>>;
// @ts-expect-error a mismatched type must be rejected
export type RejectsMismatch = Expect<Equal<typeof parsed, { name: number }>>;

test("the test runner executes TypeScript", () => {
  assert.deepEqual(parsed, { name: "Ada" });
});
