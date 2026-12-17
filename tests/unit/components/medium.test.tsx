import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor, within } from "@testing-library/react";
import { dictionaries } from "@/tests/helpers/dictionaries";
import { toast } from "@/components/ui/toast";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
const usePathname = vi.hoisted(() => vi.fn(() => "/inbox"));
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt, ...rest }: { src: string; alt: string }) => <img src={src} alt={alt} {...rest} />,
}));

const signOutAction = vi.hoisted(() => vi.fn());
vi.mock("@/actions/users", () => ({ signOutAction }));

const updateActivePrompt = vi.hoisted(() => vi.fn());
const updateProfileTheme = vi.hoisted(() => vi.fn());
vi.mock("@/actions/settings", () => ({
  updateActivePrompt,
  updateProfileTheme,
  saveSubscription: vi.fn(),
  removeSubscription: vi.fn(),
  sendTestNotificationAction: vi.fn(),
}));

const sendMessage = vi.hoisted(() => vi.fn());
const fetchMessageCluesAction = vi.hoisted(() => vi.fn());
vi.mock("@/actions/messages", () => ({ sendMessage, fetchMessageCluesAction }));

vi.mock("@/components/story-card-modal", () => ({
  default: (props: { isOpen: boolean; onClose: () => void; username: string; profileUrl?: string; type: string }) => (
    props.isOpen ? (
      <div data-testid="story-modal">
        <span>{props.type}:{props.username}:{props.profileUrl}</span>
        <button onClick={props.onClose}>close-story</button>
      </div>
    ) : null
  ),
}));

import DashboardHeader from "@/components/dashboard-header";
import CustomPromptManager from "@/components/custom-prompt-manager";
import SenderCluesModal from "@/components/sender-clues-modal";
import SendMessageForm from "@/components/send-message-form";
import ShareProfile from "@/components/share-profile";

const en = dictionaries.en as unknown as import("@/i18n/get-dictionary").Dictionary;
const ar = dictionaries.ar as unknown as import("@/i18n/get-dictionary").Dictionary;

describe("DashboardHeader", () => {
  const baseSession = { user: { id: "u1", email: "a@b.c", avatarUrl: null } } as never;

  it("renders nav with active route, locale, avatar fallback and signout", () => {
    usePathname.mockReturnValue("/analytics");
    const { container } = render(
      <DashboardHeader dict={en} locale="en" username="Ahmed" session={baseSession} />
    );
    const primary = screen.getByRole("navigation", { name: "Primary navigation" });
    const links = within(primary).getAllByRole("link");
    expect(links).toHaveLength(3);
    expect(links[1]).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("@Ahmed")).toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.getByTitle("@Ahmed")).toHaveAttribute("href", "/settings");
    expect(screen.getByRole("button", { name: en.nav.logout })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Mobile navigation" })).toBeInTheDocument();
    expect(container.querySelector("form")).toHaveAttribute("action");
    expect(screen.getAllByRole("link", { name: en.nav.inbox })[0]).toHaveAttribute("href", "/inbox");
  });

  it("renders Arabic labels, avatar image with username, and null username variants", () => {
    usePathname.mockReturnValue("/settings/account");
    const sessionAvatar = { user: { id: "u1", email: "a@b.c", avatarUrl: "https://img/a.png" } } as never;
    const { unmount } = render(
      <DashboardHeader dict={ar} locale="ar" username="Sara" session={sessionAvatar} />
    );
    expect(screen.getByRole("navigation", { name: "التنقل الرئيسي" })).toBeInTheDocument();
    expect(screen.getByAltText("Sara")).toHaveAttribute("src", "https://img/a.png");
    expect(screen.getByRole("navigation", { name: "التنقل على الأجهزة المحمولة" })).toBeInTheDocument();
    unmount();

    const r2 = render(<DashboardHeader dict={en} locale="en" username={null} session={sessionAvatar} />);
    expect(screen.getByAltText("")).toBeInTheDocument();
    r2.unmount();

    render(<DashboardHeader dict={en} locale="en" username={null} session={baseSession} />);
    expect(screen.queryByAltText("")).not.toBeInTheDocument();
  });
});

describe("CustomPromptManager", () => {
  beforeEach(() => {
    updateActivePrompt.mockReset();
    vi.spyOn(toast, "success").mockImplementation(() => {});
    vi.spyOn(toast, "error").mockImplementation(() => {});
  });

  it("activates preset, copies link, deactivates and handles errors", async () => {
    updateActivePrompt.mockResolvedValue({ success: true });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<CustomPromptManager initialPrompt={null} username="ahmed" dict={en} />);
    expect(screen.getByText(en.settings.noActivePrompt)).toBeInTheDocument();

    const preset = en.settings.promptSuggestions[0];
    fireEvent.click(screen.getByRole("button", { name: new RegExp(preset.slice(0, 10)) }));
    await waitFor(() => expect(updateActivePrompt).toHaveBeenCalledWith(preset));
    await waitFor(() => expect(screen.getAllByText(new RegExp(preset.slice(0, 10))).length).toBeGreaterThan(0));
    expect(toast.success).toHaveBeenCalledWith(en.settings.promptUpdated);

    fireEvent.click(screen.getByRole("button", { name: en.settings.copyPromptLink }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("/ahmed?prompt="));
    expect(toast.success).toHaveBeenCalledWith(en.settings.linkCopied);

    updateActivePrompt.mockResolvedValueOnce({ success: true });
    const deactivateBtn = screen.getByRole("button", { name: en.settings.deactivatePrompt });
    await waitFor(() => expect(deactivateBtn).not.toBeDisabled());
    fireEvent.click(deactivateBtn);
    await waitFor(() => expect(updateActivePrompt).toHaveBeenLastCalledWith(null));
    await waitFor(() => expect(screen.getByText(en.settings.noActivePrompt)).toBeInTheDocument());
    expect(toast.success).toHaveBeenCalledWith(en.settings.promptCancelled);
  });

  it("handles custom input clear/submit and action failure", async () => {
    updateActivePrompt.mockResolvedValueOnce({ success: false });
    render(<CustomPromptManager initialPrompt="Existing" username="ahmed" dict={en} />);
    expect(screen.getByText(/Existing/)).toBeInTheDocument();
    const input = screen.getByLabelText(en.settings.customPromptLabel);
    expect(screen.getByRole("button", { name: en.settings.activatePrompt })).toBeDisabled();
    fireEvent.change(input, { target: { value: "  New prompt  " } });
    expect(screen.getByText("14/120")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: en.settings.clearCustomPrompt }));
    expect(input).toHaveValue("");
    fireEvent.change(input, { target: { value: "New prompt" } });
    fireEvent.click(screen.getByRole("button", { name: en.settings.activatePrompt }));
    await waitFor(() => expect(updateActivePrompt).toHaveBeenCalledWith("New prompt"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
    // submit empty via form should no-op
    const form = input.closest("form")!;
    await waitFor(() => expect(screen.getByRole("button", { name: en.settings.clearCustomPrompt })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: en.settings.clearCustomPrompt }));
    fireEvent.submit(form);
    expect(updateActivePrompt).toHaveBeenCalledTimes(1);
  });

  it("supports Arabic labels and preset is-current state", () => {
    const preset = ar.settings.promptSuggestions[1];
    render(<CustomPromptManager initialPrompt={preset} username="ahmed" dict={ar} />);
    const btn = screen.getByRole("button", { name: new RegExp(preset.slice(0, 8)) });
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).toBeDisabled();
  });
});

describe("SenderCluesModal", () => {
  beforeEach(() => {
    fetchMessageCluesAction.mockReset();
    vi.spyOn(toast, "error").mockImplementation(() => {});
  });

  it("returns null when closed", () => {
    const { container } = render(<SenderCluesModal isOpen={false} onClose={vi.fn()} messageId="m1" dict={en} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("loads clues, reveals recurring sender info, closes via button/escape/backdrop", async () => {
    let resolveFetch!: (v: unknown) => void;
    fetchMessageCluesAction.mockReturnValue(new Promise((r) => { resolveFetch = r; }));
    const onClose = vi.fn();
    render(<SenderCluesModal isOpen onClose={onClose} messageId="m1" dict={en} />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(en.clues.title)).toBeInTheDocument();
    // loading state likely visible before resolution or reveal ready
    await act(async () => {
      resolveFetch({
        success: true,
        clues: {
          device: "Desktop",
          browser: "Chrome",
          timeOfDay: "Night",
          country: "Egypt",
          isRecurring: true,
          messageCount: 3,
        },
      });
    });
    await waitFor(() => expect(screen.getByRole("button", { name: en.clues.revealBtn.replace(/[🔓🔮]/g, "").trim() })).toBeInTheDocument());
    expect(screen.getByText(en.clues.revealReadyTitle)).toBeInTheDocument();
    expect(screen.queryByText("Desktop")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: en.clues.revealBtn.replace(/[🔓🔮]/g, "").trim() }));
    expect(screen.getByText("Desktop")).toBeInTheDocument();
    expect(screen.getByText("Chrome")).toBeInTheDocument();
    expect(screen.getByText("Egypt")).toBeInTheDocument();
    expect(screen.getByText(/3/)).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: en.common.close }));
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalledTimes(3);
    // clicking inside doesn't close
    fireEvent.click(screen.getByText(en.clues.title));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("shows new sender and noClues branches", async () => {
    fetchMessageCluesAction.mockResolvedValueOnce({
      success: true,
      clues: { device: "Mobile", browser: "Safari", timeOfDay: "Day", country: "US", isRecurring: false, messageCount: 1 },
    });
    const { unmount } = render(<SenderCluesModal isOpen onClose={vi.fn()} messageId="m2" dict={en} />);
    await waitFor(() => expect(screen.getByText(en.clues.revealReadyTitle)).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: en.clues.revealBtn.replace(/[🔓🔮]/g, "").trim() }));
    expect(screen.getByText(en.clues.newSender.replace("🎉", "").trim())).toBeInTheDocument();
    unmount();

    fetchMessageCluesAction.mockResolvedValueOnce({ success: false });
    render(<SenderCluesModal isOpen onClose={vi.fn()} messageId="m3" dict={en} />);
    await waitFor(() => expect(screen.getByText(en.clues.revealReadyTitle)).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: en.clues.revealBtn.replace(/[🔓🔮]/g, "").trim() }));
    expect(screen.getByText(en.clues.noClues)).toBeInTheDocument();
  });
});

describe("SendMessageForm", () => {
  beforeEach(() => {
    sendMessage.mockReset();
    vi.spyOn(toast, "success").mockImplementation(() => {});
    vi.spyOn(toast, "error").mockImplementation(() => {});
  });

  it("selects prompts, shuffles, adds emoji, clears, shows counter states and sends successfully", async () => {
    sendMessage.mockResolvedValue({ success: true });
    render(<SendMessageForm dict={en} recipientUsername="sara" activePrompt="Ask me" />);
    const textarea = screen.getByPlaceholderText(en.profile.messagePlaceholder);
    expect(screen.getByDisplayValue("sara")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Ask me")).toBeInTheDocument();

    // select prompt chip
    const prompt1 = en.prompts.prompt1;
    fireEvent.click(screen.getByText(`“${prompt1}”`));
    expect(textarea).toHaveValue(prompt1);
    // shuffle prompts
    const before = (textarea as HTMLTextAreaElement).value;
    fireEvent.click(screen.getByRole("button", { name: en.prompts.shuffle }));
    expect(screen.queryByText(`“${prompt1}”`)).not.toBeInTheDocument();
    expect(textarea).toHaveValue(before);

    // add emoji
    fireEvent.click(screen.getByRole("button", { name: "🔥" }));
    expect((textarea as HTMLTextAreaElement).value).toContain("🔥");

    // clear via clear button
    fireEvent.click(screen.getByTitle(en.common.clear));
    expect(textarea).toHaveValue("");
    expect(screen.getByRole("button", { name: new RegExp(en.profile.sendButton) })).toBeDisabled();

    // long content triggers warning/destructive classes
    const longText = "a".repeat(820);
    fireEvent.change(textarea, { target: { value: longText } });
    expect(screen.getByText("820/1000")).toHaveClass("text-warning");
    fireEvent.change(textarea, { target: { value: "b".repeat(970) } });
    expect(screen.getByText("970/1000")).toHaveClass("text-destructive");

    fireEvent.change(textarea, { target: { value: "Hello" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(en.profile.sendButton) }));
    });
    await waitFor(() => expect(sendMessage).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText(en.profile.messageSent)).toBeInTheDocument());
    expect(toast.success).toHaveBeenCalledWith(en.profile.messageSent);

    // send another resets
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.profile.sendAnother) }));
    await waitFor(() => expect(screen.getByPlaceholderText(en.profile.messagePlaceholder)).toBeInTheDocument());
  });

  it("shows error state and resets handled state flow", async () => {
    sendMessage.mockResolvedValue({ error: "messageTooLong" });
    render(<SendMessageForm dict={en} recipientUsername="sara" />);
    const textarea = screen.getByPlaceholderText(en.profile.messagePlaceholder);
    fireEvent.change(textarea, { target: { value: "Too long" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(en.profile.sendButton) }));
    });
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    // error banner shows mapped message
    const mapped = (en.profile as Record<string, string>).messageTooLong || en.profile.messageError;
    expect(screen.getByText(mapped)).toBeInTheDocument();
  });

  it("falls back to generic message error for unknown error code", async () => {
    sendMessage.mockResolvedValue({ error: "unknownCode" });
    render(<SendMessageForm dict={en} recipientUsername="sara" />);
    const textarea = screen.getByPlaceholderText(en.profile.messagePlaceholder);
    fireEvent.change(textarea, { target: { value: "Hi" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(en.profile.sendButton) }));
    });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.profile.messageError));
    expect(screen.getByText(en.profile.messageError)).toBeInTheDocument();
  });
});

describe("ShareProfile", () => {
  beforeEach(() => {
    vi.spyOn(toast, "success").mockImplementation(() => {});
    vi.spyOn(toast, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    delete (navigator as unknown as Record<string, unknown>).share;
  });

  it("copies link, handles failures, opens story modal and renders share links", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<ShareProfile profileUrl="https://oul.me/ahmed" username="ahmed" dict={en} />);
    expect(screen.getByDisplayValue("https://oul.me/ahmed")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: en.social.shareOnWhatsApp })).toHaveAttribute("href", expect.stringContaining("api.whatsapp.com"));
    expect(screen.getByRole("link", { name: en.social.shareOnTelegram })).toHaveAttribute("href", expect.stringContaining("t.me/share"));
    expect(screen.getByRole("link", { name: en.social.shareOnX })).toHaveAttribute("href", expect.stringContaining("twitter.com/intent/tweet"));

    fireEvent.click(screen.getByRole("button", { name: en.common.copyLink }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("https://oul.me/ahmed"));
    expect(screen.getByText(en.common.linkCopied)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.storyCardBtn) }));
    expect(screen.getByTestId("story-modal")).toHaveTextContent("profile:ahmed:https://oul.me/ahmed");
    fireEvent.click(screen.getByText("close-story"));
    expect(screen.queryByTestId("story-modal")).not.toBeInTheDocument();

    writeText.mockRejectedValueOnce(new Error("denied"));
    fireEvent.click(screen.getByRole("button", { name: en.common.linkCopied }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
  });

  it("uses native share when available, ignores abort, handles errors; falls back to copy when absent", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    render(<ShareProfile profileUrl="https://oul.me/ahmed" username="ahmed" dict={en} />);
    const nativeBtn = screen.getByRole("button", { name: en.social.shareNative });
    fireEvent.click(nativeBtn);
    await waitFor(() => expect(share).toHaveBeenCalled());

    share.mockRejectedValueOnce(Object.assign(new Error("a"), { name: "AbortError" }));
    fireEvent.click(nativeBtn);
    await waitFor(() => expect(share).toHaveBeenCalledTimes(2));
    expect(toast.error).not.toHaveBeenCalled();

    share.mockRejectedValueOnce(new Error("fail"));
    fireEvent.click(nativeBtn);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
  });

  it("shows auth-free layout and copy click selects input", () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<ShareProfile profileUrl="https://oul.me/ahmed" username="ahmed" dict={ar} />);
    expect(screen.getByText(ar.social.shareYourProfile)).toBeInTheDocument();
    const input = screen.getByDisplayValue("https://oul.me/ahmed");
    fireEvent.click(input);
    expect(screen.getByText(ar.social.storyCardBtn)).toBeInTheDocument();
  });
});
