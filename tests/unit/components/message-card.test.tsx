import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor, within } from "@testing-library/react";
import { dictionaries } from "@/tests/helpers/dictionaries";

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string }) => <img src={props.src} alt={props.alt} />,
}));

const fns = vi.hoisted(() => ({
  blockSender: vi.fn(),
  deleteMessage: vi.fn(),
  deleteReply: vi.fn(),
  replyToMessage: vi.fn(),
  toggleStarMessage: vi.fn(),
  reportMessage: vi.fn(),
  uploadReplyMedia: vi.fn(),
  toggleMessagePublic: vi.fn(),
  dismissReportAction: vi.fn(),
  approveFlaggedMessageAction: vi.fn(),
  togglePinMessage: vi.fn(),
}));
vi.mock("@/actions/messages", () => ({
  blockSender: fns.blockSender,
  deleteMessage: fns.deleteMessage,
  deleteReply: fns.deleteReply,
  replyToMessage: fns.replyToMessage,
  toggleStarMessage: fns.toggleStarMessage,
  reportMessage: fns.reportMessage,
  uploadReplyMedia: fns.uploadReplyMedia,
  toggleMessagePublic: fns.toggleMessagePublic,
}));
vi.mock("@/actions/moderation", () => ({
  dismissReportAction: fns.dismissReportAction,
  approveFlaggedMessageAction: fns.approveFlaggedMessageAction,
}));
vi.mock("@/actions/settings", () => ({ togglePinMessage: fns.togglePinMessage }));

vi.mock("@/components/story-card-modal", () => ({
  default: (props: { isOpen: boolean; onClose: () => void; messageContent?: string; replyContent?: string }) =>
    props.isOpen ? (
      <div data-testid="story-modal">
        <span>{props.messageContent}</span>
        <span>{props.replyContent}</span>
        <button onClick={props.onClose}>close-story</button>
      </div>
    ) : null,
}));
vi.mock("@/components/sender-clues-modal", () => ({
  default: (props: { isOpen: boolean; onClose: () => void; messageId: string }) =>
    props.isOpen ? (
      <div data-testid="clues-modal">
        <span>{props.messageId}</span>
        <button onClick={props.onClose}>close-clues</button>
      </div>
    ) : null,
}));

import MessageCard from "@/components/message-card";
import { toast } from "@/components/ui/toast";

const en = dictionaries.en as unknown as import("@/i18n/get-dictionary").Dictionary;
const ar = dictionaries.ar as unknown as import("@/i18n/get-dictionary").Dictionary;

function makeMessage(overrides: Record<string, unknown> = {}) {
  return {
    id: "m1",
    content: "Hello there",
    createdAt: "2025-03-04T10:30:00.000Z",
    status: "approved",
    ...overrides,
  } as never;
}

function renderCard(props: Partial<React.ComponentProps<typeof MessageCard>> = {}) {
  return render(
    <MessageCard message={makeMessage()} dict={en} locale="en" username="owner" {...props} />
  );
}

function writeTextMock() {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  return writeText;
}

function menu() {
  return screen.getByRole("menu");
}

describe("MessageCard", () => {
  beforeEach(() => {
    Object.values(fns).forEach((fn) => fn.mockReset());
    vi.spyOn(toast, "success").mockImplementation(() => {});
    vi.spyOn(toast, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("renders content, badges, prompt, highlighted text and copies", async () => {
    const writeText = writeTextMock();
    const { unmount } = renderCard({
      trustScore: 82,
      isPinnedInitial: true,
      searchQuery: "there",
      message: makeMessage({ content: "[سؤال: ما رأيك في أحمد؟]\n\nHello there أحمد", isReplyPublic: true }),
    });
    expect(screen.getByText(en.inbox.anonymous)).toBeInTheDocument();
    expect(screen.getByText(en.inbox.highTrust.replace(/🛡️/g, "").trim())).toBeInTheDocument();
    expect(screen.getByText(en.inbox.pinned)).toBeInTheDocument();
    expect(screen.getByText(en.inbox.publicBadge)).toBeInTheDocument();
    expect(screen.getByText("Prompt")).toBeInTheDocument();
    expect(screen.getByText(/ما رأيك في/)).toBeInTheDocument();
    expect(document.querySelectorAll("mark").length).toBeGreaterThan(0);
    expect(screen.getByRole("time")).toHaveAttribute("title");

    fireEvent.click(screen.getByRole("button", { name: en.inbox.copyMessage }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Hello there أحمد"));
    expect(toast.success).toHaveBeenCalledWith(en.inbox.messageCopied);

    writeText.mockRejectedValueOnce(new Error("nope"));
    fireEvent.click(screen.getByRole("button", { name: en.inbox.copyMessage }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
    unmount();

    // low trust, flagged, normal trust, Arabic locale
    const r2 = renderCard({ trustScore: 20, message: makeMessage({ status: "flagged" }) });
    expect(screen.getByText(en.inbox.lowTrust.replace(/⚠️/g, "").trim())).toBeInTheDocument();
    expect(screen.getByText(en.inbox.tabReported)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: en.inbox.report })).not.toBeInTheDocument();
    r2.unmount();

    renderCard({ trustScore: 50 });
    expect(screen.queryByText(en.inbox.highTrust.replace(/🛡️/g, "").trim())).not.toBeInTheDocument();
    expect(screen.queryByText(en.inbox.lowTrust.replace(/⚠️/g, "").trim())).not.toBeInTheDocument();
  });

  it("toggles star with success and failure", async () => {
    fns.toggleStarMessage.mockResolvedValue({ success: true });
    renderCard();
    const star = screen.getByRole("button", { name: en.inbox.star });
    await act(async () => { fireEvent.click(star); });
    expect(fns.toggleStarMessage).toHaveBeenCalledWith("m1");
    expect(toast.success).toHaveBeenCalledWith(en.inbox.starredSuccess);
    const unstar = screen.getByRole("button", { name: en.inbox.unstar });
    await act(async () => { fireEvent.click(unstar); });
    expect(toast.success).toHaveBeenCalledWith(en.inbox.unstarredSuccess);
    expect(screen.getByRole("button", { name: en.inbox.star })).toBeInTheDocument();

    fns.toggleStarMessage.mockResolvedValueOnce({ success: false });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.inbox.star })); });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
    expect(screen.getByRole("button", { name: en.inbox.star })).toBeInTheDocument();
  });

  it("opens story and clues modals and closes them", () => {
    renderCard({ message: makeMessage({ replyContent: "saved", isReplyPublic: true }) });
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.storyCardBtn) }));
    expect(screen.getByTestId("story-modal")).toHaveTextContent("Hello there");
    expect(screen.getByTestId("story-modal")).toHaveTextContent("saved");
    fireEvent.click(screen.getByText("close-story"));
    expect(screen.queryByTestId("story-modal")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.clues.cluesBtn) }));
    expect(screen.getByTestId("clues-modal")).toHaveTextContent("m1");
    fireEvent.click(screen.getByText("close-clues"));
    expect(screen.queryByTestId("clues-modal")).not.toBeInTheDocument();
  });

  it("composes, edits and submits replies", async () => {
    const onReplySaved = vi.fn();
    fns.replyToMessage.mockResolvedValue({ success: true });
    renderCard({ message: makeMessage({ replyContent: "old reply", isReplyPublic: true }), onReplySaved });
    expect(screen.getByText("old reply")).toBeInTheDocument();
    expect(screen.getByText("(" + en.inbox.publicReplyBadge + ")")).toBeInTheDocument();

    // edit existing reply
    fireEvent.click(screen.getAllByRole("button", { name: new RegExp(en.inbox.editReply) })[0]);
    const textarea = screen.getByPlaceholderText(en.inbox.replyPlaceholder);
    expect(textarea).toHaveValue("old reply");
    expect(screen.getByText(new RegExp("9 " + (en.inbox.reply === "Reply" ? "chars" : "chars")))).toBeInTheDocument();
    fireEvent.change(textarea, { target: { value: "updated reply" } });
    fireEvent.click(screen.getByRole("button", { name: en.inbox.replyPrivate }));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.inbox.sendReply })); });
    expect(fns.replyToMessage).toHaveBeenCalledWith("m1", "updated reply", false);
    expect(toast.success).toHaveBeenCalledWith(en.inbox.replySent);
    expect(onReplySaved).toHaveBeenCalledWith("m1", "updated reply", false, null, null);
    expect(screen.queryByPlaceholderText(en.inbox.replyPlaceholder)).not.toBeInTheDocument();
    expect(screen.getByText("updated reply")).toBeInTheDocument();

    // new reply empty is a no-op, then failure
    fns.replyToMessage.mockClear();
    fireEvent.click(screen.getAllByRole("button", { name: new RegExp(en.inbox.editReply) })[0]);
    fireEvent.change(screen.getByPlaceholderText(en.inbox.replyPlaceholder), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: en.inbox.sendReply }));
    expect(fns.replyToMessage).not.toHaveBeenCalled();
    fireEvent.change(screen.getByPlaceholderText(en.inbox.replyPlaceholder), { target: { value: "x" } });
    fns.replyToMessage.mockResolvedValueOnce({ success: false });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.inbox.sendReply })); });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);

    // cancel closes composer
    fireEvent.click(screen.getByRole("button", { name: en.common.cancel }));
    expect(screen.queryByPlaceholderText(en.inbox.replyPlaceholder)).not.toBeInTheDocument();
  });

  it("uploads, previews and removes reply media for image, video and audio", async () => {
    const onReplySaved = vi.fn();
    fns.replyToMessage.mockResolvedValue({ success: true });
    const { container } = renderCard({ onReplySaved });
    fireEvent.click(screen.getByRole("button", { name: en.inbox.reply }));
    let input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["x"], "a.png", { type: "image/png" });

    fns.uploadReplyMedia.mockResolvedValueOnce({ success: true, data: { mediaUrl: "https://m/a.png", mediaType: "image/png" } });
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(toast.success).toHaveBeenCalledWith(en.common.success);
    expect(screen.getByText("Image attached")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: en.inbox.removeAttachment }));
    expect(screen.queryByText("Image attached")).not.toBeInTheDocument();

    fns.uploadReplyMedia.mockResolvedValueOnce({ success: true, data: { mediaUrl: "https://m/v.mp4", mediaType: "video/mp4" } });
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(screen.getByText("Video attached")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: en.inbox.removeAttachment }));

    fns.uploadReplyMedia.mockResolvedValueOnce({ success: true, data: { mediaUrl: "https://m/a.mp3", mediaType: "audio/mpeg" } });
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(screen.getByText("Audio attached")).toBeInTheDocument();

    // submit with media only
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.inbox.sendReply })); });
    expect(fns.replyToMessage).toHaveBeenCalledWith("m1", "", true);
    expect(onReplySaved).toHaveBeenCalledWith("m1", "", true, "https://m/a.mp3", "audio/mpeg");

    // error branches
    fireEvent.click(screen.getByRole("button", { name: en.inbox.reply }));
    input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fns.uploadReplyMedia.mockResolvedValueOnce({ error: "fileTooLarge" });
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(toast.error).toHaveBeenCalledWith(en.inbox.mediaFileTooLarge);
    fns.uploadReplyMedia.mockResolvedValueOnce({ error: "invalidMedia" });
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(toast.error).toHaveBeenCalledWith(en.inbox.invalidMedia);
    fns.uploadReplyMedia.mockResolvedValueOnce({ error: "storageUnavailable" });
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(toast.error).toHaveBeenCalledWith(en.settings.storageUnavailable);
    fns.uploadReplyMedia.mockResolvedValueOnce({ error: "other" });
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
    fns.uploadReplyMedia.mockRejectedValueOnce(new Error("boom"));
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
    // no file -> noop
    await act(async () => { fireEvent.change(input, { target: { files: [] } }); });

    // success but missing media url -> falls to generic error branch
    fns.uploadReplyMedia.mockResolvedValueOnce({ success: true, data: {} });
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }); });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
  });

  it("renders media previews for saved image, video and audio replies", () => {
    const r1 = renderCard({
      message: makeMessage({ replyContent: "img", isReplyPublic: true, replyMediaUrl: "https://m/a.png", replyMediaType: "image/png" }),
    });
    expect(screen.getByRole("img", { name: "Reply media" })).toHaveAttribute("src", "https://m/a.png");
    r1.unmount();

    const r2 = renderCard({
      message: makeMessage({ replyContent: "vid", isReplyPublic: false, replyMediaUrl: "https://m/v.mp4", replyMediaType: "video/mp4" }),
    });
    expect(document.querySelector("video")).toHaveAttribute("src", "https://m/v.mp4");
    expect(screen.getByText("(" + en.inbox.privateReplyBadge + ")")).toBeInTheDocument();
    r2.unmount();

    renderCard({
      message: makeMessage({ replyContent: "aud", replyMediaUrl: "https://m/a.mp3", replyMediaType: "audio/mpeg" }),
    });
    expect(document.querySelector("audio")).toHaveAttribute("src", "https://m/a.mp3");
  });

  it("deletes a reply with confirmation on cancel, success and failure", async () => {
    const onReplyDeleted = vi.fn();
    fns.deleteReply.mockResolvedValue({ success: true });
    renderCard({ message: makeMessage({ replyContent: "bye", isReplyPublic: true }), onReplyDeleted });
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.inbox.deleteReply) }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.cancel }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("bye")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.inbox.deleteReply) }));
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.delete }));
    });
    expect(fns.deleteReply).toHaveBeenCalledWith("m1");
    expect(toast.success).toHaveBeenCalledWith(en.inbox.replyDeleted);
    expect(onReplyDeleted).toHaveBeenCalledWith("m1");
    expect(screen.queryByText("bye")).not.toBeInTheDocument();

    // failure
    const r2 = renderCard({ message: makeMessage({ replyContent: "keep" }) });
    fns.deleteReply.mockResolvedValueOnce({ success: false });
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.inbox.deleteReply) }));
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.delete }));
    });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
    expect(screen.getByText("keep")).toBeInTheDocument();
    r2.unmount();
  });

  it("opens and closes the overflow menu and toggles public/pin", async () => {
    const { unmount } = renderCard();
    const more = screen.getByRole("button", { name: en.inbox.moreOptions });
    fireEvent.click(more);
    expect(menu()).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: en.inbox.makePublic })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: en.inbox.pin })).not.toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    fireEvent.click(more);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    // public success
    fns.toggleMessagePublic.mockResolvedValueOnce({ success: true });
    fireEvent.click(more);
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.makePublic })); });
    expect(toast.success).toHaveBeenCalledWith(en.inbox.publishSuccess);
    expect(screen.getByText(en.inbox.publicBadge)).toBeInTheDocument();

    // pin success
    fns.togglePinMessage.mockResolvedValueOnce({ success: true });
    fireEvent.click(more);
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.pin })); });
    expect(fns.togglePinMessage).toHaveBeenCalledWith("m1");
    expect(toast.success).toHaveBeenCalledWith(en.inbox.pinSuccess);
    expect(screen.getByText(en.inbox.pinned)).toBeInTheDocument();

    // unpin success
    fns.togglePinMessage.mockResolvedValueOnce({ success: true });
    fireEvent.click(more);
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.unpin })); });
    expect(toast.success).toHaveBeenCalledWith(en.inbox.unpinSuccess);
    expect(screen.queryByText(en.inbox.pinned)).not.toBeInTheDocument();

    // unpublish success
    fns.toggleMessagePublic.mockResolvedValueOnce({ success: true });
    fireEvent.click(more);
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.makePrivate })); });
    expect(toast.success).toHaveBeenCalledWith(en.inbox.unpublishSuccess);
    expect(screen.queryByText(en.inbox.publicBadge)).not.toBeInTheDocument();
    unmount();

    // failure branches revert state
    const r2 = renderCard({ message: makeMessage({ isReplyPublic: true }) });
    fns.toggleMessagePublic.mockResolvedValueOnce({ success: false });
    fireEvent.click(screen.getByRole("button", { name: en.inbox.moreOptions }));
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.makePrivate })); });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
    expect(screen.getByText(en.inbox.publicBadge)).toBeInTheDocument();

    fns.togglePinMessage.mockResolvedValueOnce({ success: false });
    fireEvent.click(screen.getByRole("button", { name: en.inbox.moreOptions }));
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.pin })); });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
    r2.unmount();
  });

  it("copies and blocks from the menu with success and failure", async () => {
    const writeText = writeTextMock();
    const { unmount } = renderCard();
    fireEvent.click(screen.getByRole("button", { name: en.inbox.moreOptions }));
    fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.copyMessage }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Hello there"));

    fns.blockSender.mockResolvedValueOnce({ success: true });
    fireEvent.click(screen.getByRole("button", { name: en.inbox.moreOptions }));
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.blockSender })); });
    expect(toast.success).toHaveBeenCalledWith(en.inbox.senderBlocked);
    unmount();

    renderCard();
    fns.blockSender.mockResolvedValueOnce({ success: false });
    fireEvent.click(screen.getByRole("button", { name: en.inbox.moreOptions }));
    await act(async () => { fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.blockSender })); });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
  });

  it("reports a message via modal: cancel, escape, backdrop, success and failure", async () => {
    const { unmount } = renderCard();
    const more = screen.getByRole("button", { name: en.inbox.moreOptions });
    fireEvent.click(more);
    fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.report }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(en.inbox.reportTitle)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: en.common.cancel })[1]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(more);
    fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.report }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(more);
    fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.report }));
    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(more);
    fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.report }));
    fireEvent.click(screen.getByRole("radio", { name: en.inbox.reasonSpam }));
    fns.reportMessage.mockResolvedValueOnce({ success: true });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.inbox.report })); });
    expect(fns.reportMessage).toHaveBeenCalledWith("m1", "spam");
    expect(toast.success).toHaveBeenCalledWith(en.inbox.reportSuccess);
    expect(screen.getByText(en.inbox.tabReported)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: new RegExp(en.inbox.restoreMessage) })).toBeInTheDocument();
    unmount();

    renderCard();
    fireEvent.click(screen.getByRole("button", { name: en.inbox.moreOptions }));
    fireEvent.click(screen.getByRole("menuitem", { name: en.inbox.report }));
    fireEvent.click(screen.getByRole("radio", { name: en.inbox.reasonHarassment }));
    fns.reportMessage.mockResolvedValueOnce({ success: false });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.inbox.report })); });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
  });

  it("deletes the message with confirmation on cancel, success and failure", async () => {
    const onMessageDeleted = vi.fn();
    fns.deleteMessage.mockResolvedValue({ success: true });
    const { unmount } = renderCard({ onMessageDeleted });
    fireEvent.click(screen.getByRole("button", { name: en.inbox.moreOptions }));
    fireEvent.click(screen.getByRole("menuitem", { name: en.common.delete }));
    expect(screen.getByText(en.inbox.deleteConfirm)).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.cancel }));
    expect(screen.getByRole("article")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: en.inbox.moreOptions }));
    fireEvent.click(screen.getByRole("menuitem", { name: en.common.delete }));
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.delete }));
    });
    expect(fns.deleteMessage).toHaveBeenCalledWith("m1");
    expect(toast.success).toHaveBeenCalledWith(en.inbox.messageDeleted);
    expect(onMessageDeleted).toHaveBeenCalledWith("m1");
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    unmount();

    const r2 = renderCard();
    fns.deleteMessage.mockResolvedValueOnce({ success: false });
    fireEvent.click(screen.getByRole("button", { name: en.inbox.moreOptions }));
    fireEvent.click(screen.getByRole("menuitem", { name: en.common.delete }));
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.delete }));
    });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
    expect(screen.getByRole("article")).toBeInTheDocument();
    r2.unmount();
  });

  it("restores flagged messages via report dismissal or approval", async () => {
    const reports = [{ id: "r1", reason: "spam", status: "pending" }];
    fns.dismissReportAction.mockResolvedValueOnce({ success: true });
    const { unmount } = renderCard({ message: makeMessage({ status: "flagged", reports }) });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: new RegExp(en.inbox.restoreMessage) })); });
    expect(fns.dismissReportAction).toHaveBeenCalledWith("r1");
    expect(toast.success).toHaveBeenCalledWith(en.inbox.reportDismissed);
    expect(screen.queryByText(en.inbox.tabReported)).not.toBeInTheDocument();
    unmount();

    fns.approveFlaggedMessageAction.mockResolvedValueOnce({ success: true });
    const r2 = renderCard({ message: makeMessage({ status: "flagged", reports: [] }) });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: new RegExp(en.inbox.restoreMessage) })); });
    expect(fns.approveFlaggedMessageAction).toHaveBeenCalledWith("m1");
    r2.unmount();

    fns.approveFlaggedMessageAction.mockResolvedValueOnce({ success: false });
    renderCard({ message: makeMessage({ status: "flagged" }) });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: new RegExp(en.inbox.restoreMessage) })); });
    expect(toast.error).toHaveBeenCalledWith(en.common.error);
  });

  it("handles menu placement with bottom nav and sticky header, scroll, resize and touch outside", () => {
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Mobile Bottom Navigation");
    const header = document.createElement("header");
    document.body.append(nav, header);
    const originalRect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      if (this === nav) return { top: 600, bottom: 700, right: 0, left: 0, height: 100, width: 0, x: 0, y: 600, toJSON() {} } as DOMRect;
      if (this === header) return { top: 0, bottom: 60, right: 0, left: 0, height: 60, width: 0, x: 0, y: 0, toJSON() {} } as DOMRect;
      return { top: 500, bottom: 540, right: 400, left: 300, height: 40, width: 100, x: 300, y: 500, toJSON() {} } as DOMRect;
    };
    header.style.position = "sticky";
    nav.style.display = "block";

    renderCard();
    fireEvent.click(screen.getByRole("button", { name: en.inbox.moreOptions }));
    expect(menu()).toBeInTheDocument();
    fireEvent.scroll(window);
    fireEvent.resize(window);
    fireEvent.touchStart(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    Element.prototype.getBoundingClientRect = originalRect;
    nav.remove();
    header.remove();
  });

  it("uses fallback labels for Arabic and missing dictionary keys", async () => {
    const writeText = writeTextMock();
    const sparse = {
      ...en,
      inbox: {
        ...en.inbox,
        anonymous: undefined,
        pinned: undefined,
        publicBadge: undefined,
        copyMessage: undefined,
        editReply: undefined,
        deleteReply: undefined,
        replyDeleted: undefined,
        messageCopied: undefined,
        moreOptions: undefined,
        makePrivate: undefined,
        makePublic: undefined,
        unpin: undefined,
        pin: undefined,
      },
      social: {},
      clues: {},
    } as unknown as import("@/i18n/get-dictionary").Dictionary;

    const { unmount } = renderCard({
      dict: sparse,
      locale: "ar",
      isPinnedInitial: true,
      message: makeMessage({ replyContent: "رد", isReplyPublic: true, content: "[سؤال: سؤال؟]\n\nمحتوى" }),
    });
    expect(screen.getByText("مجهول")).toBeInTheDocument();
    expect(screen.getByText("مثبتة")).toBeInTheDocument();
    expect(screen.getByText("معروضة بالملف")).toBeInTheDocument();
    expect(screen.getByText("سؤال موجه")).toBeInTheDocument();
    expect(screen.getByText("تعديل")).toBeInTheDocument();
    expect(screen.getByText("حذف")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "خيارات إضافية" }));
    expect(screen.getByRole("menuitem", { name: "إخفاء من الملف" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "إلغاء التثبيت" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "إخفاء من الملف" }));
    await act(async () => {});
    unmount();

    const sparseEn = {
      ...en,
      inbox: {
        ...en.inbox,
        anonymous: undefined,
        pinned: undefined,
        publicBadge: undefined,
        copyMessage: undefined,
        editReply: undefined,
        deleteReply: undefined,
        replyDeleted: undefined,
        messageCopied: undefined,
        moreOptions: undefined,
        makePrivate: undefined,
        makePublic: undefined,
        unpin: undefined,
        pin: undefined,
      },
      social: {},
      clues: {},
    } as unknown as import("@/i18n/get-dictionary").Dictionary;
    renderCard({
      dict: sparseEn,
      locale: "en",
      isPinnedInitial: true,
      message: makeMessage({ replyContent: "reply", isReplyPublic: true }),
    });
    expect(screen.getByText("Anonymous")).toBeInTheDocument();
    expect(screen.getByText("Pinned")).toBeInTheDocument();
    expect(screen.getByText("Public")).toBeInTheDocument();
    expect(screen.getAllByText("Edit").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "More options" }));
    expect(screen.getByRole("menuitem", { name: "Hide from profile" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Unpin from profile" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy message text" }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());

    // delete reply success fallback message
    fns.deleteReply.mockResolvedValueOnce({ success: true });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.delete }));
    });
    expect(toast.success).toHaveBeenCalledWith("Reply deleted successfully");
  });
});
