import { describe, expect, it, beforeEach, vi } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeUser } from "@/tests/helpers/fixtures";

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));

import { prisma } from "@/lib/prisma";

describe("lib/prisma compatibility alias", () => {
  beforeEach(() => {
    fakeDb.reset();
    fakeDb.seed("User", [makeUser({ id: "u1", email: "a@example.com", username: "alice" })]);
  });

  it("finds a user by email", async () => {
    const user = await prisma.user.findUnique({ where: { email: "a@example.com" } });
    expect(user?.id).toBe("u1");
  });

  it("finds a user by id", async () => {
    const user = await prisma.user.findUnique({ where: { id: "u1" } });
    expect(user?.email).toBe("a@example.com");
  });

  it("returns null for unknown users or empty where", async () => {
    expect(await prisma.user.findUnique({ where: { id: "nope" } })).toBeNull();
    expect(await prisma.user.findUnique({ where: {} })).toBeNull();
  });
});
