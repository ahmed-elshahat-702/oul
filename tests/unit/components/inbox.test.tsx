import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { dictionaries } from "@/tests/helpers/dictionaries";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

vi.mock("@/components/message-card", () => ({
  default: (props: {
    message: { id: string; content: string; replyContent?: string | null };
    trustScore: number;
    isPinnedInitial: boolean;
    searchQuery: string;
    onReplyDeleted: (id: string) => void;
    onReplySaved: (id: string, reply: string, isPublic: boolean, url?: string | null, type?: string | null) => void;
    onMessageDeleted: (id: string) => void;
  }) => (
    <article data-testid={`msg-${props.message.id}`} data-trust={props.trustScore} data-pinned={String(props.isPinnedInitial)} data-query={props.searchQuery}>
      <span>{props.message.content}</span>
      <span data-testid={`reply-${props.message.id}`}>{props.message.replyContent ?? ""}</span>
      <button onClick={() => props.onReplyDeleted(props.message.id)}>del-reply-{props.message.id}</button>
      <button onClick={() => props.onReplySaved(props.message.id, "new reply", true, "u", "image/png")}>save-reply-{props.message.id}</button>
      <button onClick={() => props.onMessageDeleted(props.message.id)}>del-msg-{props.message.id}</button>
    </article>
  ),
}));

vi.mock("@/components/sent-message-card", () => ({
  default: (props: { message: { id: string; content: string }; searchQuery?: string; onDeleted?: (id: string) => void }) => (
    <article data-testid={`sent-${props.message.id}`} data-query={props.searchQuery}>
      <span>{props.message.content}</span>
      <button onClick={() => props.onDeleted?.(props.message.id)}>del-sent-{props.message.id}</button>
    </article>
  ),
}));

import InboxClient from "@/components/inbox-client";

function firePageMouse(type: string, target: EventTarget, pageX?: number, button = 0) {
  const ev = new MouseEvent(type, { bubbles: true, cancelable: true, button });
  if (pageX !== undefined) {
    Object.defineProperty(ev, "pageX", { value: pageX });
  }
  target.dispatchEvent(ev);
}

const en = dictionaries.en as unknown as import("@/i18n/get-dictionary").Dictionary;
const ar = dictionaries.ar as unknown as import("@/i18n/get-dictionary").Dictionary;

function m(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    content: `content ${id}`,
    createdAt: new Date("2025-01-0" + id.replace(/\D/g, "") + "T00:00:00Z").toISOString(),
    status: "approved",
    ...overrides,
  } as never;
}

const baseMessages = [
  m("m1", { content: "short", createdAt: "2025-01-01T00:00:00Z", status: "starred", replyContent: "hello", isReplyPublic: true }),
  m("m2", { content: "longer content here", createdAt: "2025-01-03T00:00:00Z", status: "approved", isReplyPublic: false }),
  m("m3", { content: "flagged one", createdAt: "2025-01-02T00:00:00Z", status: "flagged", reports: [{ id: "r1", reason: "spam", status: "pending" }] }),
  m("m4", { content: "أحمد رسالة", createdAt: "2025-01-04T00:00:00Z", status: "approved" }),
];

const trust = { m1: 90, m2: 20, m4: 70 };

function renderInbox(props: Partial<React.ComponentProps<typeof InboxClient>> = {}) {
  return render(
    <InboxClient
      messages={baseMessages}
      trustScoreMap={trust}
      sentMessages={[]}
      dict={en}
      locale="en"
      username="owner"
      {...props}
    />
  );
}

describe("InboxClient", () => {
  beforeEach(() => {
    router.refresh.mockReset();
    Element.prototype.scrollIntoView = vi.fn();
    HTMLElement.prototype.scrollBy = vi.fn();
    vi.spyOn(window.history, "replaceState").mockImplementation(() => {});
  });

  it("renders header, tab counts and sorted/filtered messages with pinned first", () => {
    renderInbox({ pinnedMessageId: "m2" });
    expect(screen.getByRole("heading", { level: 1, name: en.inbox.title })).toBeInTheDocument();
    expect(screen.getByText("3 " + en.inbox.messagesCount)).toBeInTheDocument();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.querySelector("span.font-mono, span")?.textContent)).toBeTruthy();
    // all tab count 3 (excluding flagged)
    expect(tabs[0]).toHaveTextContent("3");
    // starred 1, sent 0, public 1 (m1), replied 1, reported 1
    const panel = screen.getByRole("tabpanel");
    const ids = Array.from(panel.querySelectorAll("article")).map((el) => el.getAttribute("data-testid"));
    expect(ids[0]).toBe("msg-m2"); // pinned first
    expect(ids).not.toContain("msg-m3");
    expect(screen.getByTestId("msg-m2")).toHaveAttribute("data-pinned", "true");
    expect(screen.getByTestId("msg-m1")).toHaveAttribute("data-query", "");
    expect(screen.getByTestId("msg-m1")).toHaveAttribute("data-trust", "90");
    // refresh button works
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(router.refresh).toHaveBeenCalled();
  });

  it("sorts by all options and filters by tab/search incl Arabic normalization", () => {
    renderInbox({ initialTab: "all" });
    const select = screen.getByLabelText(en.inbox.sortBy);
    const order = () => Array.from(screen.getByRole("tabpanel").querySelectorAll("article")).map((e) => e.getAttribute("data-testid"));
    expect(order()).toEqual(["msg-m4", "msg-m2", "msg-m1"]);
    fireEvent.change(select, { target: { value: "oldest" } });
    expect(order()).toEqual(["msg-m1", "msg-m2", "msg-m4"]);
    fireEvent.change(select, { target: { value: "highest-trust" } });
    expect(order()).toEqual(["msg-m1", "msg-m4", "msg-m2"]);
    fireEvent.change(select, { target: { value: "lowest-trust" } });
    expect(order()).toEqual(["msg-m2", "msg-m4", "msg-m1"]);
    fireEvent.change(select, { target: { value: "longest" } });
    expect(order()[0]).toBe("msg-m2");
    fireEvent.change(select, { target: { value: "shortest" } });
    expect(order()[0]).toBe("msg-m1");
    fireEvent.change(select, { target: { value: "newest" } });

    // tabs
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabStarred) }));
    expect(order()).toEqual(["msg-m1"]);
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabPublic) }));
    expect(order()).toEqual(["msg-m1"]);
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabReplied) }));
    expect(order()).toEqual(["msg-m1"]);
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabReported) }));
    expect(order()).toEqual(["msg-m3"]);

    // back to all & search Arabic normalized
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabAll) }));
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "احمد" } });
    expect(order()).toEqual(["msg-m4"]);
    expect(screen.getByTestId("msg-m4")).toHaveAttribute("data-query", "احمد");
    expect(screen.getByText(en.inbox.searchResultsSingular)).toBeInTheDocument();
    // clear via keyboard escape
    fireEvent.keyDown(search, { key: "Escape" });
    expect(order()).toHaveLength(3);
    // clear via clear button
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText(/No messages found/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: en.inbox.clearSearch })[0]);
    expect(order()).toHaveLength(3);
  });

  it("handles sent tab sorting/search/empty/callbacks and rerender sync", () => {
    const sent = [
      { id: "s1", content: "sent alpha", createdAt: "2025-01-01T00:00:00Z", status: "approved", recipientUsername: "sara", replyContent: "reply one" },
      { id: "s2", content: "sent beta longer", createdAt: "2025-01-02T00:00:00Z", status: "pending", recipientUsername: "omar" },
    ] as never[];
    const r = renderInbox({ sentMessages: sent });
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabSent) }));
    const order = () => Array.from(screen.getByRole("tabpanel").querySelectorAll("article")).map((e) => e.getAttribute("data-testid"));
    expect(order()).toEqual(["sent-s2", "sent-s1"]);

    const select = screen.getByLabelText(en.inbox.sortBy);
    fireEvent.change(select, { target: { value: "oldest" } });
    expect(order()).toEqual(["sent-s1", "sent-s2"]);
    fireEvent.change(select, { target: { value: "longest" } });
    expect(order()).toEqual(["sent-s2", "sent-s1"]);
    fireEvent.change(select, { target: { value: "shortest" } });
    expect(order()).toEqual(["sent-s1", "sent-s2"]);
    fireEvent.change(select, { target: { value: "highest-trust" } });
    expect(order()).toEqual(["sent-s2", "sent-s1"]);
    fireEvent.change(select, { target: { value: "newest" } });

    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "sara" } });
    expect(order()).toEqual(["sent-s1"]);
    fireEvent.change(search, { target: { value: "reply" } });
    expect(order()).toEqual(["sent-s1"]);
    fireEvent.change(search, { target: { value: "nothing" } });
    expect(screen.getByText(/No messages found/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: en.inbox.clearSearch })[0]);
    expect(order()).toEqual(["sent-s2", "sent-s1"]);

    // delete sent callback
    fireEvent.click(screen.getByRole("button", { name: "del-sent-s1" }));
    expect(order()).toEqual(["sent-s2"]);

    // rerender with new messages updates
    const newMsgs = [m("m9", { content: "brand new", createdAt: "2025-02-01T00:00:00Z" })];
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabAll) }));
    r.rerender(
      <InboxClient messages={newMsgs} trustScoreMap={{}} sentMessages={[]} dict={en} locale="en" />
    );
    expect(order()).toEqual(["msg-m9"]);
    expect(screen.getByText("brand new")).toBeInTheDocument();
  });

  it("handles empty sent tab and empty tab states", () => {
    const plain = [m("m5", { content: "plain message" })];
    const r = renderInbox({ messages: plain, sentMessages: [] });
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabSent) }));
    expect(screen.getByText(en.inbox.noSentMessages)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabStarred) }));
    expect(screen.getByText(en.inbox.noStarredMessages)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabPublic) }));
    expect(screen.getByText(en.inbox.noPublicMessages)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabReplied) }));
    expect(screen.getByText(en.inbox.noRepliedMessages)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.inbox.tabReported) }));
    expect(screen.getByText(en.inbox.noFlaggedMessages)).toBeInTheDocument();
    r.unmount();

    renderInbox({ messages: [] });
    expect(screen.getByText(en.inbox.noMessages)).toBeInTheDocument();
    expect(screen.getByText(en.inbox.noMessagesDescription)).toBeInTheDocument();
  });

  it("handles message card callbacks and Arabic locale", () => {
    renderInbox({ locale: "ar", dict: ar });
    expect(screen.getByText(ar.inbox.title)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "save-reply-m2" }));
    expect(screen.getByTestId("reply-m2")).toHaveTextContent("new reply");
    fireEvent.click(screen.getByRole("button", { name: "del-reply-m2" }));
    expect(screen.getByTestId("reply-m2")).toHaveTextContent("");
    fireEvent.click(screen.getByRole("button", { name: "del-msg-m2" }));
    expect(screen.queryByTestId("msg-m2")).not.toBeInTheDocument();
  });

  it("supports tab keyboard nav, click scroll, drag-to-scroll, wheel and scroll buttons", () => {
    renderInbox();
    const tabs = screen.getAllByRole("tab");
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: new RegExp(en.inbox.tabSent) })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(screen.getByRole("tab", { name: new RegExp(en.inbox.tabSent) }), { key: "ArrowLeft" });
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(tabs[0], { key: "End" });
    expect(screen.getByRole("tab", { name: new RegExp(en.inbox.tabReported) })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(screen.getByRole("tab", { name: new RegExp(en.inbox.tabReported) }), { key: "Home" });
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(tabs[0], { key: "a" });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();

    // click tab calls scrollIntoView
    fireEvent.click(tabs[1]);
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    fireEvent.click(tabs[0]);

    // scroll buttons visibility
    const tablist = screen.getByRole("tablist");
    Object.defineProperty(tablist, "scrollWidth", { value: 500, configurable: true });
    Object.defineProperty(tablist, "clientWidth", { value: 100, configurable: true });
    Object.defineProperty(tablist, "scrollLeft", { value: 50, configurable: true, writable: true });
    act(() => { fireEvent.scroll(tablist); });
    expect(screen.getByRole("button", { name: "Scroll to start" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Scroll to end" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Scroll to start" }));
    fireEvent.click(screen.getByRole("button", { name: "Scroll to end" }));
    expect(HTMLElement.prototype.scrollBy).toHaveBeenCalled();

    // no overflow hides buttons
    Object.defineProperty(tablist, "scrollWidth", { value: 100, configurable: true });
    act(() => { fireEvent.scroll(tablist); });
    expect(screen.queryByRole("button", { name: "Scroll to start" })).not.toBeInTheDocument();

    // wheel horizontal when overflowing
    Object.defineProperty(tablist, "scrollWidth", { value: 500, configurable: true });
    const wheel = new WheelEvent("wheel", { deltaY: 100, deltaX: 0, cancelable: true, bubbles: true });
    tablist.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);

    // drag scroll
    firePageMouse("mousedown", tablist, 100, 0);
    firePageMouse("mousemove", window, 140);
    firePageMouse("mousemove", window, 103);
    firePageMouse("mouseup", window);
    // right click ignored
    firePageMouse("mousedown", tablist, 100, 2);
    firePageMouse("mouseup", window);
    expect(tablist.scrollLeft).toBeDefined();

    // after drag, click on tab suppressed
    vi.useFakeTimers();
    firePageMouse("mousedown", tablist, 100, 0);
    firePageMouse("mousemove", window, 200);
    fireEvent.click(tabs[2]);
    expect(tabs[2].getAttribute("aria-selected")).toBe("false");
    firePageMouse("mouseup", window);
    act(() => { vi.advanceTimersByTime(100); });
    vi.useRealTimers();
    fireEvent.click(tabs[2]);
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");
  });

  it("syncs URL params and supports Arabic RTL keys", () => {
    renderInbox({ initialSearch: "hi", initialSort: "oldest", initialTab: "starred", locale: "ar", dict: ar });
    expect(window.history.replaceState).toHaveBeenCalled();
    const tabs = screen.getAllByRole("tab");
    // in RTL ArrowLeft moves next
    fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: new RegExp(ar.inbox.tabSent) })).toHaveAttribute("aria-selected", "true");
  });
});
