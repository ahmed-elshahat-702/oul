import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fakeDb } from "@/tests/helpers/fake-db";
import { makeMessage, makeUser } from "@/tests/helpers/fixtures";

const { sendEmailMock, sendPushMock } = vi.hoisted(() => ({
  sendEmailMock: vi.fn(),
  sendPushMock: vi.fn(),
}));

vi.mock("@/prisma/db", () => ({ db: fakeDb.db }));
vi.mock("@/lib/email", () => ({ sendNewMessageNotificationEmail: sendEmailMock }));
vi.mock("@/lib/web-push", () => ({ sendPushToUser: sendPushMock }));

import { classifyMessageToxicity, processModerationJob } from "@/lib/moderation";

const jsonRes = (body: unknown, ok = true) =>
  ({ ok, json: async () => body }) as unknown as Response;

const perspectiveBody = (scores: Partial<Record<string, number>>) => ({
  attributeScores: Object.fromEntries(
    Object.entries(scores).map(([k, v]) => [k, { summaryScore: { value: v } }]),
  ),
});

describe("lib/moderation — classifyMessageToxicity", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubEnv("PERSPECTIVE_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns a clean score when no AI keys are configured", async () => {
    expect(await classifyMessageToxicity("hello")).toEqual({ isToxic: false, score: 0 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uses Perspective's max of toxicity, severe toxicity and threat", async () => {
    vi.stubEnv("PERSPECTIVE_API_KEY", "p-key");
    fetchMock.mockResolvedValue(
      jsonRes(perspectiveBody({ TOXICITY: 0.2, SEVERE_TOXICITY: 0.75, THREAT: 0.1 })),
    );

    const result = await classifyMessageToxicity("bad text");
    expect(result).toEqual({ isToxic: true, score: 0.75 });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("commentanalyzer.googleapis.com"),
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("marks scores below 0.7 as not toxic and tolerates missing attributes", async () => {
    vi.stubEnv("PERSPECTIVE_API_KEY", "p-key");
    fetchMock.mockResolvedValue(jsonRes(perspectiveBody({ TOXICITY: 0.69 })));
    expect(await classifyMessageToxicity("meh")).toEqual({ isToxic: false, score: 0.69 });

    fetchMock.mockResolvedValue(jsonRes({}));
    expect(await classifyMessageToxicity("meh")).toEqual({ isToxic: false, score: 0 });
  });

  it("falls back to Gemini when Perspective responds with an error", async () => {
    vi.stubEnv("PERSPECTIVE_API_KEY", "p-key");
    vi.stubEnv("GEMINI_API_KEY", "g-key");
    fetchMock
      .mockResolvedValueOnce(jsonRes({}, false))
      .mockResolvedValueOnce(
        jsonRes({
          candidates: [
            { content: { parts: [{ text: JSON.stringify({ isToxic: true, score: 0.9 }) }] } },
          ],
        }),
      );

    expect(await classifyMessageToxicity("text")).toEqual({ isToxic: true, score: 0.9 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toContain("generativelanguage.googleapis.com");
  });

  it("falls back to Gemini when Perspective throws", async () => {
    vi.stubEnv("PERSPECTIVE_API_KEY", "p-key");
    vi.stubEnv("GEMINI_API_KEY", "g-key");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(
        jsonRes({
          candidates: [
            { content: { parts: [{ text: JSON.stringify({ isToxic: false, score: 0.05 }) }] } },
          ],
        }),
      );

    expect(await classifyMessageToxicity("text")).toEqual({ isToxic: false, score: 0.05 });
    expect(warnSpy).toHaveBeenCalled();
  });

  it("uses Gemini fallback scores when the score field is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "g-key");
    fetchMock.mockResolvedValueOnce(
      jsonRes({ candidates: [{ content: { parts: [{ text: '{"isToxic":true}' }] } }] }),
    );
    expect(await classifyMessageToxicity("x")).toEqual({ isToxic: true, score: 0.8 });

    fetchMock.mockResolvedValueOnce(
      jsonRes({ candidates: [{ content: { parts: [{ text: '{"isToxic":false}' }] } }] }),
    );
    expect(await classifyMessageToxicity("x")).toEqual({ isToxic: false, score: 0.1 });
  });

  it("returns clean when Gemini output is malformed, empty, non-ok or throws", async () => {
    vi.stubEnv("GEMINI_API_KEY", "g-key");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    fetchMock.mockResolvedValueOnce(
      jsonRes({ candidates: [{ content: { parts: [{ text: "not json" }] } }] }),
    );
    expect(await classifyMessageToxicity("x")).toEqual({ isToxic: false, score: 0 });

    fetchMock.mockResolvedValueOnce(jsonRes({ candidates: [] }));
    expect(await classifyMessageToxicity("x")).toEqual({ isToxic: false, score: 0 });

    fetchMock.mockResolvedValueOnce(jsonRes({}, false));
    expect(await classifyMessageToxicity("x")).toEqual({ isToxic: false, score: 0 });

    fetchMock.mockRejectedValueOnce(new Error("boom"));
    expect(await classifyMessageToxicity("x")).toEqual({ isToxic: false, score: 0 });
    expect(warnSpy).toHaveBeenCalled();
  });
});

describe("lib/moderation — processModerationJob", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fakeDb.reset();
    sendEmailMock.mockReset();
    sendPushMock.mockReset();
    sendPushMock.mockResolvedValue({ sent: 1, failed: 0 });
    sendEmailMock.mockResolvedValue({ success: true });
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("PERSPECTIVE_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("AUTH_URL", "https://app.test");
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("returns false when the message does not exist", async () => {
    expect(await processModerationJob("missing", "r1")).toBe(false);
    expect(fakeDb.calls.filter((c) => c.method === "update")).toHaveLength(0);
  });

  it.each(["approved", "flagged", "read", "starred"])(
    "is idempotent and skips processing for status %s",
    async (status) => {
      fakeDb.seed("Message", [makeMessage({ id: "m1", status })]);
      expect(await processModerationJob("m1", "r1")).toBe(true);
      expect(fakeDb.calls.filter((c) => c.method === "update")).toHaveLength(0);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(sendPushMock).not.toHaveBeenCalled();
    },
  );

  it("flags toxic messages without notifying the recipient", async () => {
    vi.stubEnv("PERSPECTIVE_API_KEY", "p-key");
    fetchMock.mockResolvedValue(
      jsonRes(perspectiveBody({ TOXICITY: 0.95 })),
    );
    fakeDb.seed("Message", [makeMessage({ id: "m1", content: "toxic", status: "pending" })]);

    expect(await processModerationJob("m1", "r1")).toBe(true);
    expect(fakeDb.rows("Message")[0]).toMatchObject({ status: "flagged", toxicityScore: 0.95 });
    expect(sendPushMock).not.toHaveBeenCalled();
    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it("approves clean messages and sends a push notification", async () => {
    fakeDb.seed("Message", [makeMessage({ id: "m1", content: "nice", status: "pending" })]);

    expect(await processModerationJob("m1", "r1")).toBe(true);
    expect(fakeDb.rows("Message")[0]).toMatchObject({ status: "approved", toxicityScore: 0 });
    expect(sendPushMock).toHaveBeenCalledWith("r1", {
      title: "وصلتك رسالة جديدة! 💬",
      body: "شخص ما أرسل لك رسالة جديدة في صراحتك",
      url: "/inbox",
    });
  });

  it("sends an email only when RESEND_API_KEY and emailNotifications are enabled", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_key");
    fakeDb.seed("Message", [makeMessage({ id: "m1", status: "pending" })]);
    fakeDb.seed("User", [
      makeUser({
        id: "r1",
        email: "r@example.com",
        username: "recipient",
        privacySettings: { emailNotifications: true },
      }),
    ]);

    expect(await processModerationJob("m1", "r1")).toBe(true);
    expect(sendEmailMock).toHaveBeenCalledWith({
      recipientEmail: "r@example.com",
      recipientUsername: "recipient",
      appUrl: "https://app.test",
    });
  });

  it("skips email when the recipient disabled email notifications", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_key");
    fakeDb.seed("Message", [makeMessage({ id: "m1", status: "pending" })]);
    fakeDb.seed("User", [
      makeUser({
        id: "r1",
        email: "r@example.com",
        privacySettings: { emailNotifications: false },
      }),
    ]);

    expect(await processModerationJob("m1", "r1")).toBe(true);
    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it("skips user lookup for email when RESEND_API_KEY is absent", async () => {
    fakeDb.seed("Message", [makeMessage({ id: "m1", status: "pending" })]);

    expect(await processModerationJob("m1", "r1")).toBe(true);
    expect(fakeDb.calls.filter((c) => c.model === "User")).toHaveLength(0);
    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it("swallows email errors and still returns true", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_key");
    sendEmailMock.mockRejectedValue(new Error("smtp down"));
    fakeDb.seed("Message", [makeMessage({ id: "m1", status: "pending" })]);
    fakeDb.seed("User", [
      makeUser({ id: "r1", email: "r@example.com", privacySettings: { emailNotifications: true } }),
    ]);

    expect(await processModerationJob("m1", "r1")).toBe(true);
    expect(warnSpy).toHaveBeenCalled();
  });

  it("returns false and logs when the message lookup throws", async () => {
    fakeDb.failNext("Message", "first", new Error("db down"));
    expect(await processModerationJob("m1", "r1")).toBe(false);
    expect(errorSpy).toHaveBeenCalled();
  });
});
