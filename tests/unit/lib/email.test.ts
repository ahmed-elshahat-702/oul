import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

import { sendNewMessageNotificationEmail } from "@/lib/email";

describe("lib/email", () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    sendMock.mockReset();
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("EMAIL_FROM", "");
    vi.stubEnv("AUTH_URL", "");
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    warnSpy.mockRestore();
  });

  it("no-ops without an API key", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const result = await sendNewMessageNotificationEmail({
      recipientEmail: "a@example.com",
      appUrl: "https://oul.app",
    });
    expect(result).toEqual({ success: false, reason: "no_api_key" });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("sends a localized notification email with the inbox link", async () => {
    sendMock.mockResolvedValue({ error: null });
    const result = await sendNewMessageNotificationEmail({
      recipientEmail: "a@example.com",
      recipientUsername: "alice",
      appUrl: "https://oul.app/",
    });

    expect(result).toEqual({ success: true });
    expect(sendMock).toHaveBeenCalledTimes(1);
    const payload = sendMock.mock.calls[0][0];
    expect(payload).toMatchObject({
      from: "قول <notifications@resend.dev>",
      to: ["a@example.com"],
      subject: expect.stringContaining("قول"),
    });
    expect(payload.html).toContain("https://oul.app/inbox");
    expect(payload.html).not.toContain("https://oul.app//inbox");
    expect(payload.html).toContain("@alice");
  });

  it("uses EMAIL_FROM when configured and works without a username", async () => {
    vi.stubEnv("EMAIL_FROM", "Oul <hello@oul.app>");
    sendMock.mockResolvedValue({ error: null });

    await sendNewMessageNotificationEmail({
      recipientEmail: "a@example.com",
      appUrl: "https://oul.app",
    });

    const payload = sendMock.mock.calls[0][0];
    expect(payload.from).toBe("Oul <hello@oul.app>");
    expect(payload.html).not.toContain("@undefined");
    expect(payload.html).not.toContain("@null");
  });

  it("returns the Resend error payload", async () => {
    const error = { message: "rate limited" };
    sendMock.mockResolvedValue({ error });

    const result = await sendNewMessageNotificationEmail({
      recipientEmail: "a@example.com",
      appUrl: "https://oul.app",
    });
    expect(result).toEqual({ success: false, error });
    expect(warnSpy).toHaveBeenCalled();
  });

  it("catches thrown errors", async () => {
    sendMock.mockRejectedValue(new Error("network"));
    const result = await sendNewMessageNotificationEmail({
      recipientEmail: "a@example.com",
      appUrl: "https://oul.app",
    });
    expect(result.success).toBe(false);
    expect((result as { error: unknown }).error).toBeInstanceOf(Error);
    expect(warnSpy).toHaveBeenCalled();
  });
});
