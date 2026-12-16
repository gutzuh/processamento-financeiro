import express from "express";
import { Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { matchesIdempotentRequest } from "./idempotency";

const prisma = new PrismaClient();
const app = express();

app.use(express.json({ limit: "32kb" }));

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.get("/health/ready", async (_request, response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    response.json({ status: "ready" });
  } catch {
    response.status(503).json({ status: "unavailable" });
  }
});

const createAccountSchema = z.object({ name: z.string().trim().min(1).max(120) });

app.post("/accounts", async (request, response) => {
  const parsed = createAccountSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid account", details: parsed.error.flatten() });
    return;
  }

  const account = await prisma.account.create({ data: parsed.data });
  response.status(201).json({ ...account, balanceCents: account.balanceCents.toString() });
});

app.get("/accounts", async (_request, response) => {
  const accounts = await prisma.account.findMany({ orderBy: { createdAt: "desc" } });
  response.json(accounts.map((account) => ({
    ...account,
    balanceCents: account.balanceCents.toString(),
  })));
});

const createEntrySchema = z.object({
  accountId: z.string().uuid(),
  type: z.enum(["INCOME", "EXPENSE"]),
  amountCents: z.string().regex(/^[1-9]\d{0,14}$/),
  description: z.string().trim().min(1).max(240),
});

app.post("/entries", async (request, response) => {
  const idempotencyKey = request.header("Idempotency-Key");
  if (!idempotencyKey || idempotencyKey.length > 128) {
    response.status(400).json({ error: "A valid Idempotency-Key header is required" });
    return;
  }

  const parsed = createEntrySchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid entry", details: parsed.error.flatten() });
    return;
  }

  const input = parsed.data;
  try {
    const result = await prisma.$transaction(async (transaction) => {
      const existing = await transaction.entry.findUnique({ where: { idempotencyKey } });
      if (existing) {
        if (!matchesIdempotentRequest(existing, input)) throw new Error("IDEMPOTENCY_KEY_REUSED");
        return { entry: existing, created: false };
      }

      const amount = BigInt(input.amountCents);
      if (input.type === "EXPENSE") {
        const debit = await transaction.account.updateMany({
          where: { id: input.accountId, balanceCents: { gte: amount } },
          data: { balanceCents: { decrement: amount } },
        });
        if (debit.count === 0) {
          const account = await transaction.account.findUnique({ where: { id: input.accountId } });
          throw new Error(account ? "INSUFFICIENT_FUNDS" : "ACCOUNT_NOT_FOUND");
        }
      } else {
        const credit = await transaction.account.updateMany({
          where: { id: input.accountId },
          data: { balanceCents: { increment: amount } },
        });
        if (credit.count === 0) throw new Error("ACCOUNT_NOT_FOUND");
      }

      const entry = await transaction.entry.create({
        data: { ...input, amountCents: amount, idempotencyKey },
      });
      return { entry, created: true };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    response.status(result.created ? 201 : 200).json({ ...result.entry, amountCents: result.entry.amountCents.toString() });
  } catch (error) {
    if (error instanceof Error && error.message === "IDEMPOTENCY_KEY_REUSED") {
      response.status(409).json({ error: "Idempotency-Key was already used with a different request" });
      return;
    }
    if (error instanceof Error && error.message === "INSUFFICIENT_FUNDS") {
      response.status(409).json({ error: "Insufficient funds" });
      return;
    }
    if (error instanceof Error && error.message === "ACCOUNT_NOT_FOUND") {
      response.status(404).json({ error: "Account not found" });
      return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await prisma.entry.findUnique({ where: { idempotencyKey } });
      if (existing) {
        if (!matchesIdempotentRequest(existing, input)) {
          response.status(409).json({ error: "Idempotency-Key was already used with a different request" });
          return;
        }
        response.status(200).json({ ...existing, amountCents: existing.amountCents.toString() });
        return;
      }
    }
    response.status(500).json({ error: "Unable to process entry" });
  }
});

export { app, prisma };
