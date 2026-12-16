import assert from "node:assert/strict";
import test from "node:test";
import { matchesIdempotentRequest, type EntryRequestFingerprint, type StoredEntryFingerprint } from "./idempotency";

const request: EntryRequestFingerprint = {
  accountId: "00000000-0000-4000-8000-000000000001",
  type: "EXPENSE",
  amountCents: "1250",
  description: "Compra",
};

const stored: StoredEntryFingerprint = {
  ...request,
  amountCents: 1250n,
};

test("same idempotency key and same request are accepted as a replay", () => {
  assert.equal(matchesIdempotentRequest(stored, request), true);
});

test("same idempotency key with a different account is rejected", () => {
  assert.equal(matchesIdempotentRequest(stored, { ...request, accountId: "00000000-0000-4000-8000-000000000002" }), false);
});

test("same idempotency key with a different type is rejected", () => {
  assert.equal(matchesIdempotentRequest(stored, { ...request, type: "INCOME" }), false);
});

test("same idempotency key with a different amount is rejected", () => {
  assert.equal(matchesIdempotentRequest(stored, { ...request, amountCents: "1251" }), false);
});

test("same idempotency key with a different description is rejected", () => {
  assert.equal(matchesIdempotentRequest(stored, { ...request, description: "Outra compra" }), false);
});
