import { describe, expect, it, beforeEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeMessage, makeUser } from "@/tests/helpers/fixtures";

describe("FakeDb", () => {
  beforeEach(() => {
    fakeDb.reset();
  });

  it("creates rows with model defaults and generated ids", async () => {
    const created = await fakeDb.db.orm.public.Message.create({
      recipientId: "u1",
      content: "hi",
      senderFingerprint: "fp",
    });

    expect(created.id).toBeTruthy();
    expect(created.status).toBe("pending");
    expect(created.senderDeleted).toBe(false);
    expect(created.createdAt).toBeInstanceOf(Date);
    expect(fakeDb.rows("Message")).toHaveLength(1);
  });

  it("returns clones so callers cannot mutate the store", async () => {
    fakeDb.seed("User", [makeUser({ id: "u1" })]);
    const found = await fakeDb.db.orm.public.User.where({ id: "u1" }).first();
    found!.bio = "mutated";

    const fresh = await fakeDb.db.orm.public.User.where({ id: "u1" }).first();
    expect(fresh!.bio).toBeNull();
  });

  it("filters by object equality, first/all/count", async () => {
    fakeDb.seed("Message", [
      makeMessage({ id: "m1", recipientId: "u1", status: "approved" }),
      makeMessage({ id: "m2", recipientId: "u1", status: "flagged" }),
      makeMessage({ id: "m3", recipientId: "u2", status: "approved" }),
    ]);

    const all = await fakeDb.db.orm.public.Message.where({ recipientId: "u1" }).all();
    expect(all.map((m) => m.id)).toEqual(["m1", "m2"]);

    const first = await fakeDb.db.orm.public.Message.where({ recipientId: "u2" }).first();
    expect(first?.id).toBe("m3");

    const count = await fakeDb.db.orm.public.Message.where({
      recipientId: "u1",
      status: "approved",
    }).count();
    expect(count).toBe(1);
  });

  it("supports predicate where with .in()", async () => {
    fakeDb.seed("User", [
      makeUser({ id: "u1", username: "a" }),
      makeUser({ id: "u2", username: "b" }),
      makeUser({ id: "u3", username: "c" }),
    ]);

    const found = await fakeDb.db.orm.public.User.where((u) =>
      u.id.in(["u1", "u3"]),
    ).all();
    expect(found.map((u) => u.id)).toEqual(["u1", "u3"]);
  });

  it("supports orderBy desc/asc on dates", async () => {
    fakeDb.seed("Message", [
      makeMessage({ id: "old", createdAt: new Date("2026-01-01") }),
      makeMessage({ id: "new", createdAt: new Date("2026-03-01") }),
      makeMessage({ id: "mid", createdAt: new Date("2026-02-01") }),
    ]);

    const desc = await fakeDb.db.orm.public.Message.where({ recipientId: "user-1" })
      .orderBy((m) => m.createdAt.desc())
      .all();
    expect(desc.map((m) => m.id)).toEqual(["new", "mid", "old"]);

    const asc = await fakeDb.db.orm.public.Message.where({ recipientId: "user-1" })
      .orderBy((m) => m.createdAt.asc())
      .all();
    expect(asc.map((m) => m.id)).toEqual(["old", "mid", "new"]);
  });

  it("updates only matching rows", async () => {
    fakeDb.seed("Message", [
      makeMessage({ id: "m1", recipientId: "u1" }),
      makeMessage({ id: "m2", recipientId: "u2" }),
    ]);

    await fakeDb.db.orm.public.Message.where({ id: "m1" }).update({
      status: "flagged",
      toxicityScore: 0.9,
    });

    const [m1, m2] = await fakeDb.db.orm.public.Message.where((m) =>
      m.recipientId.in(["u1", "u2"]),
    ).all();
    const byId = Object.fromEntries([m1, m2].map((m) => [m.id, m]));
    expect(byId.m1.status).toBe("flagged");
    expect(byId.m1.toxicityScore).toBe(0.9);
    expect(byId.m2.status).toBe("approved");
  });

  it("deletes matching rows", async () => {
    fakeDb.seed("WordFilter", [
      { id: "w1", userId: "u1", word: "bad" },
      { id: "w2", userId: "u2", word: "worse" },
    ]);

    const deleted = await fakeDb.db.orm.public.WordFilter.where({ id: "w1" }).delete();
    expect(deleted).toBe(1);
    expect(fakeDb.rows("WordFilter").map((r) => r.id)).toEqual(["w2"]);
  });

  it("injecting failures throws once and records calls", async () => {
    fakeDb.seed("User", [makeUser({ id: "u1" })]);
    fakeDb.failNext("User", "update", new Error("boom"));

    await expect(
      fakeDb.db.orm.public.User.where({ id: "u1" }).update({ bio: "x" }),
    ).rejects.toThrow("boom");

    await expect(
      fakeDb.db.orm.public.User.where({ id: "u1" }).update({ bio: "y" }),
    ).resolves.toBe(1);
    expect(fakeDb.calls.some((c) => c.model === "User" && c.method === "update")).toBe(true);
  });

  it("reset clears stores, calls and queued failures", async () => {
    fakeDb.seed("User", [makeUser({ id: "u1" })]);
    fakeDb.failNext("User", "first");
    fakeDb.reset();

    expect(fakeDb.rows("User")).toHaveLength(0);
    expect(fakeDb.calls).toHaveLength(0);
    const result = await fakeDb.db.orm.public.User.where({ id: "u1" }).first();
    expect(result).toBeNull();
  });
});
