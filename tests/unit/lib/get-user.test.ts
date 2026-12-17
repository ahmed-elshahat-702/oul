import { describe, expect, it, beforeEach, vi } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeUser } from "@/tests/helpers/fixtures";

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return { ...actual, cache: <T,>(fn: T) => fn };
});

import { getUserByUsername } from "@/lib/get-user";

describe("lib/get-user", () => {
  beforeEach(() => fakeDb.reset());

  it("returns null for an empty username without querying", async () => {
    expect(await getUserByUsername("")).toBeNull();
    expect(fakeDb.calls).toHaveLength(0);
  });

  it("returns the matching user", async () => {
    fakeDb.seed("User", [makeUser({ id: "u1", username: "alice" })]);
    const user = await getUserByUsername("alice");
    expect(user?.id).toBe("u1");
  });

  it("returns null when no user matches", async () => {
    expect(await getUserByUsername("nobody")).toBeNull();
  });
});
