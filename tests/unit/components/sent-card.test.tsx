import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act, waitFor, within } from "@testing-library/react";
import { dictionaries } from "@/tests/helpers/dictionaries";
import { toast } from "@/components/ui/toast";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

const deleteSentForMe = vi.hoisted(() => vi.fn());
const deleteSentForEveryone = vi.hoisted(() => vi.fn());
vi.mock("@/actions/messages", () => ({ deleteSentForMe, deleteSentForEveryone }));

import SentMessageCard from "@/components/sent-message-card";

const en = dictionaries.en as unknown as import("@/i18n/get-dictionary").Dictionary;
const ar = dictionaries.ar as unknown as import("@/i18n/get-dictionary").Dictionary;

function msg(overrides: Record<string, unknown> = {}) {
  return {
    id: "m1",
    content: "Hello recipient",
    createdAt: new Date("2025-01-02T10:30:00Z").toISOString(),
    status: "approved",
    recipientUsername: "sara",
    ...overrides,
  } as never;
}

describe("SentMessageCard", () => {
  beforeEach(() => {
    deleteSentForMe.mockReset();
    deleteSentForEveryone.mockReset();
    vi.spyOn(toast, "success").mockImplementation(() => {});
    vi.spyOn(toast, "error").mockImplementation(() => {});
  });

  it("renders approved message with recipient, public reply, date, and copies text", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(
      <SentMessageCard
        message={msg({ replyContent: "Public reply", isReplyPublic: true, recipientUsername: "sara" })}
        dict={en}
        locale="en"
        searchQuery="Hello"
      />
    );
    expect(screen.getByText("@sara")).toBeInTheDocument();
    expect(screen.getByText("Delivered")).toBeInTheDocument();
    expect(screen.getByText("Replied")).toBeInTheDocument();
    expect(screen.getByText("They replied:")).toBeInTheDocument();
    expect(screen.getByText("Public reply")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /@sara/ })).toHaveAttribute("href", "/sara");
    expect(screen.getByRole("article")).toBeInTheDocument();
    expect(document.querySelector("mark")?.textContent).toBe("Hello");

    fireEvent.click(screen.getByRole("button", { name: en.inbox.copyMessage }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Hello recipient"));
    expect(toast.success).toHaveBeenCalledWith(en.inbox.messageCopied);

    writeText.mockRejectedValueOnce(new Error("fail"));
    fireEvent.click(screen.getByRole("button", { name: en.inbox.copyMessage }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
  });

  it("renders pending/flagged statuses, null recipient, non-public reply, Arabic locale", () => {
    const { unmount } = render(
      <SentMessageCard message={msg({ status: "pending", recipientUsername: null })} dict={en} locale="en" />
    );
    expect(screen.getByText("Deleted User")).toBeInTheDocument();
    expect(screen.getByText("Pending review")).toBeInTheDocument();
    unmount();

    const r2 = render(
      <SentMessageCard message={msg({ status: "flagged", replyContent: "Secret", isReplyPublic: false })} dict={en} locale="en" />
    );
    expect(screen.getByText("Reported")).toBeInTheDocument();
    expect(screen.queryByText("They replied:")).not.toBeInTheDocument();
    expect(screen.queryByText("Secret")).not.toBeInTheDocument();
    r2.unmount();

    render(<SentMessageCard message={msg({ recipientUsername: "sara" })} dict={ar} locale="ar" />);
    expect(screen.getByText("إلى:")).toBeInTheDocument();
  });

  it("parses custom prompt question and highlights Arabic variants", () => {
    render(
      <SentMessageCard
        message={msg({ content: "[سؤال: ما رأيك في أحمد؟]\n\nأحمد شخص رائع" })}
        dict={en}
        locale="en"
        searchQuery="احمد"
      />
    );
    expect(screen.getByText("Prompt Question:")).toBeInTheDocument();
    expect(screen.getByText(/ما رأيك في/)).toBeInTheDocument();
    const marks = Array.from(document.querySelectorAll("mark")).map((m) => m.textContent);
    expect(marks).toContain("أحمد");
  });

  it("handles search query regex escaping and non-matching query", () => {
    render(
      <SentMessageCard
        message={msg({ content: "a.b.c text" })}
        dict={en}
        locale="en"
        searchQuery="a.b"
      />
    );
    expect(document.querySelector("mark")?.textContent).toBe("a.b");
    render(
      <SentMessageCard
        message={msg({ id: "m2", content: "nothing" })}
        dict={en}
        locale="en"
        searchQuery="zzz"
      />
    );
    expect(document.querySelectorAll("mark")).toHaveLength(1);
  });

  it("toggles delete menu, closes on outside click and Escape", () => {
    render(<SentMessageCard message={msg()} dict={en} locale="en" />);
    const menuBtn = screen.getByRole("button", { name: en.inbox.sent.deleteOptions });
    fireEvent.click(menuBtn);
    expect(screen.getByText(en.inbox.sent.deleteForMe)).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByText(en.inbox.sent.deleteForMe)).not.toBeInTheDocument();
    fireEvent.click(menuBtn);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByText(en.inbox.sent.deleteForMe)).not.toBeInTheDocument();
    fireEvent.click(menuBtn);
    fireEvent.keyDown(window, { key: "a" });
    expect(screen.getByText(en.inbox.sent.deleteForMe)).toBeInTheDocument();
    // click inside menu doesn't close
    fireEvent.mouseDown(screen.getByText(en.inbox.sent.deleteForMe));
    expect(screen.getByText(en.inbox.sent.deleteForMe)).toBeInTheDocument();
  });

  it("deletes for me on success and failure", async () => {
    deleteSentForMe.mockResolvedValueOnce({ success: true });
    const onDeleted = vi.fn();
    const { unmount } = render(<SentMessageCard message={msg()} dict={en} locale="en" onDeleted={onDeleted} />);
    fireEvent.click(screen.getByRole("button", { name: en.inbox.sent.deleteOptions }));
    await act(async () => {
      fireEvent.click(screen.getByText(en.inbox.sent.deleteForMe));
    });
    await waitFor(() => expect(onDeleted).toHaveBeenCalledWith("m1"));
    expect(toast.success).toHaveBeenCalledWith(en.inbox.sent.deletedForMe);
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    unmount();

    deleteSentForMe.mockResolvedValueOnce({ success: false });
    render(<SentMessageCard message={msg()} dict={en} locale="en" />);
    fireEvent.click(screen.getByRole("button", { name: en.inbox.sent.deleteOptions }));
    await act(async () => {
      fireEvent.click(screen.getByText(en.inbox.sent.deleteForMe));
    });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
    expect(screen.getByRole("article")).toBeInTheDocument();
  });

  it("deletes for everyone via confirm dialog on success, cancel and failure", async () => {
    const onDeleted = vi.fn();
    const { unmount } = render(<SentMessageCard message={msg()} dict={en} locale="en" onDeleted={onDeleted} />);
    fireEvent.click(screen.getByRole("button", { name: en.inbox.sent.deleteOptions }));
    fireEvent.click(screen.getByText(en.inbox.sent.deleteForEveryone));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: en.common.cancel }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    deleteSentForEveryone.mockResolvedValueOnce({ success: true });
    fireEvent.click(screen.getByRole("button", { name: en.inbox.sent.deleteOptions }));
    fireEvent.click(screen.getByText(en.inbox.sent.deleteForEveryone));
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.inbox.sent.deleteForEveryone }));
    });
    await waitFor(() => expect(onDeleted).toHaveBeenCalledWith("m1"));
    expect(toast.success).toHaveBeenCalledWith(en.inbox.sent.deletedForEveryone);
    unmount();

    deleteSentForEveryone.mockResolvedValueOnce({ success: false });
    render(<SentMessageCard message={msg()} dict={en} locale="en" />);
    fireEvent.click(screen.getByRole("button", { name: en.inbox.sent.deleteOptions }));
    fireEvent.click(screen.getByText(en.inbox.sent.deleteForEveryone));
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.inbox.sent.deleteForEveryone }));
    });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
  });
});
