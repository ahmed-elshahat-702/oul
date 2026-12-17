import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { dictionaries } from "@/tests/helpers/dictionaries";

// Mock next/navigation & next/link
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

const addReactionAction = vi.hoisted(() => vi.fn());
vi.mock("@/actions/reactions", () => ({ addReactionAction }));

const updateProfileTheme = vi.hoisted(() => vi.fn());
vi.mock("@/actions/settings", () => ({ updateProfileTheme }));

const getLocale = vi.hoisted(() => vi.fn());
vi.mock("@/lib/get-locale", () => ({ getLocale }));
const getDictionary = vi.hoisted(() => vi.fn());
vi.mock("@/i18n/get-dictionary", () => ({ getDictionary }));

import ProfileNotFound from "@/components/profile-not-found";
import AnalyticsStoryButton from "@/components/analytics-story-button";
import EmojiReactions from "@/components/emoji-reactions";
import ProfileShareBar from "@/components/profile-share-bar";
import InstallPrompt from "@/components/install-prompt";
import ThemePicker from "@/components/theme-picker";
import { toast } from "@/components/ui/toast";
import { ALLOWED_EMOJIS } from "@/lib/constants";

const en = dictionaries.en as unknown as import("@/i18n/get-dictionary").Dictionary;
const ar = dictionaries.ar as unknown as import("@/i18n/get-dictionary").Dictionary;

function setMatchMedia(matches: (q: string) => boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: matches(query),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

describe("ProfileNotFound", () => {
  it("renders English and Arabic versions", async () => {
    getLocale.mockResolvedValueOnce("en");
    getDictionary.mockResolvedValueOnce(en);
    const ui = await ProfileNotFound();
    const { unmount } = render(ui);
    expect(screen.getByText("This profile doesn't exist")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back home" })).toHaveAttribute("href", "/");
    unmount();

    getLocale.mockResolvedValueOnce("ar");
    getDictionary.mockResolvedValueOnce(ar);
    const uiAr = await ProfileNotFound();
    render(uiAr);
    expect(screen.getByText("هذا الملف غير موجود")).toBeInTheDocument();
    expect(document.querySelector('a[href="/register"]')).not.toBeNull();
  });
});

describe("AnalyticsStoryButton", () => {
  it("renders label stripped of emoji and opens modal", async () => {
    const { container } = render(
      <AnalyticsStoryButton
        data={{ username: "ahmed", totalVisitors: 10, uniqueSenders: 5, peakHour: "22:00" }}
        dict={en}
      />
    );
    const btn = screen.getByRole("button");
    expect(btn.textContent).not.toContain("📸");
    fireEvent.click(btn);
    expect(screen.getByText(en.analytics.storyCardTitle)).toBeInTheDocument();
    expect(container).toBeTruthy();
  });
});

describe("EmojiReactions", () => {
  beforeEach(() => {
    addReactionAction.mockReset();
    localStorage.clear();
  });

  it("loads stored reactions, reacts optimistically and updates counts", async () => {
    const emoji = ALLOWED_EMOJIS[0];
    localStorage.setItem("oul_reactions_m1", JSON.stringify([emoji]));
    addReactionAction.mockResolvedValue({ success: true, counts: { [emoji]: 4 } });
    render(<EmojiReactions messageId="m1" initialCounts={{ [emoji]: 1 }} />);
    await waitFor(() => expect(screen.getAllByRole("button")[0]).toHaveClass("bg-primary-500/15"));
    fireEvent.click(screen.getByRole("button", { name: `React ${emoji}` }));
    await waitFor(() => expect(addReactionAction).toHaveBeenCalledWith("m1", emoji));
    await waitFor(() => expect(screen.getByText("4")).toBeInTheDocument());
  });

  it("handles first reaction, storage read failure, action errors", async () => {
    const getItemSpy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("denied"); });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const emoji = ALLOWED_EMOJIS[1] ?? ALLOWED_EMOJIS[0];
    addReactionAction.mockRejectedValueOnce(new Error("boom"));
    render(<EmojiReactions messageId="m2" />);
    getItemSpy.mockRestore();
    fireEvent.click(screen.getByRole("button", { name: `React ${emoji}` }));
    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(localStorage.getItem("oul_reactions_m2")).toContain(emoji);
  });

  it("handles unsuccessful action result", async () => {
    const emoji = ALLOWED_EMOJIS[0];
    addReactionAction.mockResolvedValueOnce({ success: false });
    render(<EmojiReactions messageId="m3" initialCounts={{}} />);
    fireEvent.click(screen.getByRole("button", { name: `React ${emoji}` }));
    await waitFor(() => expect(addReactionAction).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: `React ${emoji}` })).toBeInTheDocument();
  });
});

describe("ProfileShareBar", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("copies link via clipboard and via fallback", async () => {
    const success = vi.spyOn(toast, "success");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const { unmount } = render(
      <ProfileShareBar profileUrl="https://oul.me/u" username="u" dict={en} />
    );
    fireEvent.click(screen.getByTitle(en.common.copyLink));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("https://oul.me/u"));
    expect(success).toHaveBeenCalledWith(en.common.linkCopied);
    unmount();

    writeText.mockRejectedValue(new Error("nope"));
    const execCommand = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", { value: execCommand, configurable: true });
    render(<ProfileShareBar profileUrl="https://oul.me/u" username="u" dict={en} />);
    fireEvent.click(screen.getByTitle(en.common.copyLink));
    await waitFor(() => expect(execCommand).toHaveBeenCalledWith("copy"));
  });

  it("uses native share: success, abort, failure falls back to copy", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    const { unmount } = render(
      <ProfileShareBar profileUrl="https://oul.me/u" username="u" dict={en} />
    );
    fireEvent.click(screen.getByTitle(en.social.shareNative));
    await waitFor(() => expect(share).toHaveBeenCalled());
    unmount();

    share.mockRejectedValueOnce(Object.assign(new Error("abort"), { name: "AbortError" }));
    const r2 = render(<ProfileShareBar profileUrl="https://oul.me/u" username="u" dict={en} />);
    fireEvent.click(screen.getByTitle(en.social.shareNative));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(2));
    expect(writeText).not.toHaveBeenCalled();
    r2.unmount();

    share.mockRejectedValueOnce(new Error("fail"));
    render(<ProfileShareBar profileUrl="https://oul.me/u" username="u" dict={en} />);
    fireEvent.click(screen.getByTitle(en.social.shareNative));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
  });

  it("opens WhatsApp when web share unavailable", async () => {
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<ProfileShareBar profileUrl="https://oul.me/u" username="u" dict={ar} />);
    fireEvent.click(screen.getByTitle(ar.social.shareNative));
    expect(open).toHaveBeenCalledWith(
      expect.stringContaining("api.whatsapp.com"),
      "_blank",
      "noopener,noreferrer"
    );
  });
});

describe("InstallPrompt", () => {
  beforeEach(() => {
    setMatchMedia(() => false);
    Object.defineProperty(navigator, "userAgent", { value: "Mozilla/5.0 (Windows NT 10.0)", configurable: true });
    Object.defineProperty(navigator, "standalone", { value: false, configurable: true });
  });

  it("returns null initially and shows prompt on beforeinstallprompt, installs", async () => {
    const { container } = render(<InstallPrompt dict={en} />);
    expect(container).toBeEmptyDOMElement();

    const event = new Event("beforeinstallprompt", { cancelable: true });
    const prompt = vi.fn().mockResolvedValue(undefined);
    const userChoice = Promise.resolve({ outcome: "accepted" as const });
    Object.assign(event, { prompt, userChoice });
    act(() => {
      window.dispatchEvent(event);
    });
    expect(screen.getByText(en.settings.installApp)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: en.settings.installBtn }));
    await waitFor(() => expect(prompt).toHaveBeenCalled());
  });

  it("dismisses prompt and keeps deferred prompt on dismissed outcome", async () => {
    render(<InstallPrompt dict={en} />);
    const event = new Event("beforeinstallprompt", { cancelable: true });
    const prompt = vi.fn().mockResolvedValue(undefined);
    Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome: "dismissed" as const }) });
    act(() => { window.dispatchEvent(event); });
    fireEvent.click(screen.getByRole("button", { name: en.settings.installBtn }));
    await waitFor(() => expect(prompt).toHaveBeenCalled());
    expect(screen.getByText(en.settings.installApp)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: en.common.close }));
    expect(screen.queryByText(en.settings.installApp)).not.toBeInTheDocument();
  });

  it("shows iOS instructions and hides when standalone", () => {
    Object.defineProperty(navigator, "userAgent", { value: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", configurable: true });
    const { unmount } = render(<InstallPrompt dict={en} />);
    expect(screen.getByText(en.settings.iosInstallInstructions)).toBeInTheDocument();
    unmount();

    setMatchMedia((q) => q.includes("standalone"));
    Object.defineProperty(navigator, "userAgent", { value: "Mozilla/5.0 (Windows NT 10.0)", configurable: true });
    const r2 = render(<InstallPrompt dict={en} />);
    expect(r2.container).toBeEmptyDOMElement();
  });
});

describe("ThemePicker", () => {
  beforeEach(() => {
    updateProfileTheme.mockReset();
    vi.spyOn(toast, "success").mockImplementation(() => {});
    vi.spyOn(toast, "error").mockImplementation(() => {});
  });

  it("selects theme, calls callback and action success/error", async () => {
    updateProfileTheme.mockResolvedValue({ success: true });
    const onThemeChange = vi.fn();
    render(<ThemePicker initialTheme="default" dict={en} onThemeChange={onThemeChange} />);
    const buttons = screen.getAllByRole("button");
    // select second theme
    const sunsetName = en.settings.profileThemes.sunset.name;
    const target = screen.getByText(sunsetName).closest("button")!;
    fireEvent.click(target);
    expect(onThemeChange).toHaveBeenCalledWith("sunset");
    await waitFor(() => expect(updateProfileTheme).toHaveBeenCalledWith("sunset"));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    // click same again -> no-op
    fireEvent.click(target);
    expect(updateProfileTheme).toHaveBeenCalledTimes(1);

    updateProfileTheme.mockResolvedValueOnce({ success: false });
    const midnight = screen.getByText(en.settings.profileThemes.midnight.name).closest("button")!;
    await waitFor(() => expect(midnight).not.toBeDisabled());
    fireEvent.click(midnight);
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
  });

  it("covers all theme cards and selected check", () => {
    render(<ThemePicker initialTheme="minimal" dict={ar} />);
    expect(screen.getByText(ar.settings.profileThemes.minimal.name)).toBeInTheDocument();
    const selected = screen.getByText(ar.settings.profileThemes.minimal.name).closest("button")!;
    expect(selected).toHaveAttribute("aria-pressed", "true");
  });
});
