export interface EntryRequestFingerprint {
  accountId: string;
  type: string;
  amountCents: string;
  description: string;
}

export interface StoredEntryFingerprint {
  accountId: string;
  type: string;
  amountCents: bigint;
  description: string;
}

export function matchesIdempotentRequest(
  existing: StoredEntryFingerprint,
  input: EntryRequestFingerprint,
): boolean {
  return existing.accountId === input.accountId
    && existing.type === input.type
    && existing.amountCents === BigInt(input.amountCents)
    && existing.description === input.description;
}
