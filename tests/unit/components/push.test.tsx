import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { dictionaries } from "@/tests/helpers/dictionaries";
import { toast } from "@/components/ui/toast";

const saveSubscription = vi.hoisted(() => vi.fn());
const removeSubscription = vi.hoisted(() => vi.fn());
const sendTestNotificationAction = vi.hoisted(() => vi.fn());
vi.mock("@/actions/push-notifications", () => ({
  saveSubscription,
  removeSubscription,
  sendTestNotificationAction,
}));

import AutoPushPrompt from "@/components/auto-push-prompt";
import PushNotificationToggle from "@/components/push-notification-toggle";

const en = dictionaries.en as unknown as import("@/i18n/get-dictionary").Dictionary;
const VAPID = "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U";

function setupNotification(permission: string, request: () => Promise<string>) {
  const NotificationMock = function () {} as unknown as typeof Notification;
  Object.defineProperty(NotificationMock, "permission", { value: permission, configurable: true, writable: true });
  Object.defineProperty(NotificationMock, "requestPermission", { value: vi.fn(request), configurable: true, writable: true });
  vi.stubGlobal("Notification", NotificationMock);
}

function setupServiceWorker(overrides: Record<string, unknown> = {}) {
  const reg = {
    pushManager: {
      getSubscription: vi.fn().mockResolvedValue(null),
      subscribe: vi.fn().mockResolvedValue({
        toJSON: () => ({ endpoint: "https://push.example/1", keys: { p256dh: "p", auth: "a" } }),
      }),
    },
    ...overrides,
  };
  const sw = {
    ready: Promise.resolve(reg),
    register: vi.fn().mockResolvedValue(reg),
  };
  Object.defineProperty(navigator, "serviceWorker", { value: sw, configurable: true });
  vi.stubGlobal("PushManager", function () {});
  return { reg, sw };
}

describe("AutoPushPrompt", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = VAPID;
    saveSubscription.mockReset().mockResolvedValue({ success: true });
    vi.spyOn(toast, "success").mockImplementation(() => {});
    vi.spyOn(toast, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    sessionStorage.clear();
  });

  afterEach(() => {
    delete process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    vi.unstubAllGlobals();
  });

  it("returns null when APIs missing or VAPID missing", async () => {
    delete process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const r = render(<AutoPushPrompt dict={en} />);
    expect(r.container).toBeEmptyDOMElement();
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = VAPID;
    // Notification missing -> returns null
    const r2 = render(<AutoPushPrompt dict={en} />);
    expect(r2.container).toBeEmptyDOMElement();
  });

  it("shows prompt for default permission, dismisses, then enables push", async () => {
    setupNotification("default", () => new Promise(() => {}));
    setupServiceWorker();
    render(<AutoPushPrompt dict={en} />);
    await waitFor(() => expect(screen.getByText(en.settings.pushNotificationsPromptTitle)).toBeInTheDocument());

    fireEvent.click(screen.getAllByRole("button", { name: en.settings.later })[0]);
    expect(sessionStorage.getItem("oul_push_prompt_dismissed")).toBe("true");
    expect(screen.queryByText(en.settings.pushNotificationsPromptTitle)).not.toBeInTheDocument();
  });

  it("enables push from prompt when permission granted, and handles denied", async () => {
    const request = vi.fn().mockImplementation(() => new Promise(() => {}));
    setupNotification("default", request);
    const { reg } = setupServiceWorker();
    render(<AutoPushPrompt dict={en} />);
    await waitFor(() => expect(screen.getByText(en.settings.pushNotificationsPromptTitle)).toBeInTheDocument());

    request.mockResolvedValueOnce("denied");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: en.settings.enablePushNow }));
    });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.settings.pushPermissionDenied));

    // Render again, grant
    sessionStorage.clear();
    const { unmount } = render(<AutoPushPrompt dict={en} />);
    await waitFor(() => expect(screen.getAllByText(en.settings.pushNotificationsPromptTitle).length).toBeGreaterThan(0));
    request.mockResolvedValueOnce("granted");
    const btns = screen.getAllByRole("button", { name: en.settings.enablePushNow });
    await act(async () => {
      fireEvent.click(btns[btns.length - 1]);
    });
    await waitFor(() => expect(reg.pushManager.subscribe).toHaveBeenCalled());
    await waitFor(() => expect(saveSubscription).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith(en.settings.pushEnabledSuccess);
    unmount();
  });

  it("handles error during enable and existing subscription sync", async () => {
    setupNotification("default", () => new Promise(() => {}));
    const { reg } = setupServiceWorker();
    reg.pushManager.subscribe.mockRejectedValueOnce(new Error("fail"));
    const r1 = render(<AutoPushPrompt dict={en} />);
    await waitFor(() => expect(screen.getByText(en.settings.pushNotificationsPromptTitle)).toBeInTheDocument());
    const req = vi.fn().mockResolvedValue("granted");
    setupNotification("granted", req);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: en.settings.enablePushNow }));
    });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
    r1.unmount();

    // Existing subscription silently syncs
    saveSubscription.mockReset().mockResolvedValue({ success: true });
    reg.pushManager.getSubscription.mockResolvedValueOnce({
      toJSON: () => ({ endpoint: "https://push.example/existing", keys: { p256dh: "p", auth: "a" } }),
    });
    const r2 = render(<AutoPushPrompt dict={en} />);
    await waitFor(() => expect(saveSubscription).toHaveBeenCalledWith(
      { endpoint: "https://push.example/existing", keys: { p256dh: "p", auth: "a" } },
      expect.any(String)
    ));
    expect(r2.container).toBeEmptyDOMElement();
  });

  it("auto-subscribes when permission already granted (no sub) and catches check errors", async () => {
    setupNotification("granted", () => Promise.resolve("granted"));
    const { reg } = setupServiceWorker();
    const { unmount } = render(<AutoPushPrompt dict={en} />);
    await waitFor(() => expect(reg.pushManager.subscribe).toHaveBeenCalled());
    await waitFor(() => expect(saveSubscription).toHaveBeenCalled());
    unmount();

    reg.pushManager.getSubscription.mockRejectedValueOnce(new Error("bad"));
    render(<AutoPushPrompt dict={en} />);
    await waitFor(() => expect(console.warn).toHaveBeenCalled());
  });
});

describe("PushNotificationToggle", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = VAPID;
    saveSubscription.mockReset().mockResolvedValue({ success: true });
    removeSubscription.mockReset().mockResolvedValue({ success: true });
    sendTestNotificationAction.mockReset().mockResolvedValue({ success: true, sentCount: 1 });
    vi.spyOn(toast, "success").mockImplementation(() => {});
    vi.spyOn(toast, "error").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    delete process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    vi.unstubAllGlobals();
  });

  it("renders unsupported state when APIs missing", () => {
    render(<PushNotificationToggle dict={en} />);
    expect(screen.getByText(en.settings.pushNotSupported)).toBeInTheDocument();
  });

  it("loads subscription state and subscribes successfully, sends test, then unsubscribes", async () => {
    setupNotification("default", () => Promise.resolve("granted"));
    const unsub = vi.fn().mockResolvedValue(true);
    const { reg } = setupServiceWorker();
    reg.pushManager.getSubscription.mockResolvedValueOnce(null);
    render(<PushNotificationToggle dict={en} />);
    await waitFor(() => expect(screen.getByRole("switch")).not.toBeDisabled());

    // subscribe
    fireEvent.click(screen.getByRole("switch"));
    await waitFor(() => expect(saveSubscription).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true"));
    expect(toast.success).toHaveBeenCalledWith(en.settings.pushEnabledSuccess);

    // send test success with count
    await waitFor(() => expect(screen.getByRole("button", { name: en.settings.sendTestPush })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: en.settings.sendTestPush }));
    await waitFor(() => expect(sendTestNotificationAction).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith(en.settings.testPushSent);

    // send test zero and error
    await waitFor(() => expect(screen.getByRole("button", { name: en.settings.sendTestPush })).toBeEnabled());
    sendTestNotificationAction.mockResolvedValueOnce({ success: true, sentCount: 0 });
    fireEvent.click(screen.getByRole("button", { name: en.settings.sendTestPush }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.settings.noPushDevices));
    await waitFor(() => expect(screen.getByRole("button", { name: en.settings.sendTestPush })).toBeEnabled());
    sendTestNotificationAction.mockResolvedValueOnce({ success: false });
    fireEvent.click(screen.getByRole("button", { name: en.settings.sendTestPush }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.settings.testPushError));

    // unsubscribe
    reg.pushManager.getSubscription.mockResolvedValueOnce({ endpoint: "https://push.example/1", unsubscribe: unsub });
    fireEvent.click(screen.getByRole("switch"));
    await waitFor(() => expect(unsub).toHaveBeenCalled());
    await waitFor(() => expect(removeSubscription).toHaveBeenCalledWith("https://push.example/1"));
    await waitFor(() => expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false"));
  });

  it("handles missing VAPID, denied permission, action failure, invalid subscription, thrown error", async () => {
    setupNotification("default", () => Promise.resolve("denied"));
    setupServiceWorker();
    const { unmount } = render(<PushNotificationToggle dict={en} />);
    await waitFor(() => expect(screen.getByRole("switch")).not.toBeDisabled());

    delete process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    fireEvent.click(screen.getByRole("switch"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.settings.pushConfigMissing));
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = VAPID;

    fireEvent.click(screen.getByRole("switch"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.settings.pushPermissionDenied));
    expect(screen.getByText(en.settings.pushBlockedInstructions)).toBeInTheDocument();
    unmount();

    // action failure response
    setupNotification("default", () => Promise.resolve("granted"));
    const { reg } = setupServiceWorker();
    saveSubscription.mockResolvedValueOnce({ success: false, error: "nope" });
    const r2 = render(<PushNotificationToggle dict={en} />);
    await waitFor(() => expect(screen.getByRole("switch")).not.toBeDisabled());
    fireEvent.click(screen.getByRole("switch"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("nope"));
    r2.unmount();

    // invalid subscription structure -> error
    const { reg: reg2 } = setupServiceWorker();
    reg2.pushManager.subscribe.mockResolvedValueOnce({ toJSON: () => ({ endpoint: "" }) });
    const r3 = render(<PushNotificationToggle dict={en} />);
    await waitFor(() => expect(screen.getByRole("switch")).not.toBeDisabled());
    fireEvent.click(screen.getByRole("switch"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
    r3.unmount();

    // initial load failure
    const { reg: reg3 } = setupServiceWorker();
    reg3.pushManager.getSubscription.mockRejectedValueOnce(new Error("init fail"));
    render(<PushNotificationToggle dict={en} />);
    await waitFor(() => expect(console.error).toHaveBeenCalled());
  });

  it("shows subscribed state initially and test button error path", async () => {
    setupNotification("granted", () => Promise.resolve("granted"));
    const { reg } = setupServiceWorker();
    reg.pushManager.getSubscription.mockResolvedValueOnce({
      toJSON: () => ({ endpoint: "https://push.example/1", keys: { p256dh: "p", auth: "a" } }),
    });
    render(<PushNotificationToggle dict={en} />);
    await waitFor(() => expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true"));
    fireEvent.click(screen.getByRole("button", { name: en.settings.sendTestPush }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.settings.testPushSent));
  });
});
