import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { dictionaries } from "@/tests/helpers/dictionaries";
import { toast } from "@/components/ui/toast";

import StoryCardModal from "@/components/story-card-modal";
import InsightsStoryModal from "@/components/insights-story-modal";

const en = dictionaries.en as unknown as import("@/i18n/get-dictionary").Dictionary;

function makeCtx() {
  const gradient = { addColorStop: vi.fn() };
  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    font: "",
    textAlign: "",
    textBaseline: "",
    lineWidth: 1,
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
    fillRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 15 })),
  };
  return ctx;
}

function setupCanvas(options: { dataUrl?: string | null; blob?: Blob | null; toBlobThrow?: boolean; toBlobThrowAbort?: boolean } = {}) {
  const ctx = makeCtx();
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  const toDataURL = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(options.dataUrl === undefined ? "data:image/png;base64,AAA" : (options.dataUrl ?? ""));
  const toBlob = vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb: BlobCallback) => {
    if (options.toBlobThrowAbort) throw Object.assign(new Error("abort"), { name: "AbortError" });
    if (options.toBlobThrow) throw new Error("blob fail");
    cb(options.blob === undefined ? new Blob(["img"], { type: "image/png" }) : options.blob);
  });
  return { ctx, getContext, toDataURL, toBlob };
}

describe("StoryCardModal", () => {
  beforeEach(() => {
    vi.spyOn(toast, "success").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    delete (navigator as unknown as Record<string, unknown>).canShare;
    delete (navigator as unknown as Record<string, unknown>).share;
  });

  it("renders profile story, generates canvas, switches theme, downloads, fullscreen and closes", async () => {
    const { ctx } = setupCanvas();
    const onClose = vi.fn();
    render(
      <StoryCardModal isOpen onClose={onClose} dict={en} type="profile" username="ahmed" profileUrl="https://oul.me/ahmed" />
    );
    await waitFor(() => expect(screen.getByRole("img", { name: en.social.storyCardTitle })).toBeInTheDocument());
    expect(ctx.fillText).toHaveBeenCalledWith("قول • Oul", 540, 220);
    expect(ctx.fillText).toHaveBeenCalledWith("@ahmed", 540, 870);
    expect(document.body.style.overflow).toBe("hidden");

    // theme switch
    const sunsetBtn = screen.getByRole("button", { name: en.social.storyThemeSunset });
    fireEvent.click(sunsetBtn);
    expect(sunsetBtn).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => expect(ctx.createLinearGradient).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: en.social.storyThemeEmerald }));

    // download
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.downloadImage) }));
    expect(clickSpy).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith(en.social.storyCardSaved);

    // fullscreen via floating button
    const fullscreenBtns = screen.getAllByRole("button", { name: en.social.storyFullscreen });
    fireEvent.click(fullscreenBtns[0]);
    // close fullscreen with escape
    fireEvent.keyDown(document, { key: "Escape" });
    // open again via bottom button
    fireEvent.click(screen.getAllByRole("button", { name: en.social.storyFullscreen })[1]);
    // click lightbox backdrop
    const lightbox = document.querySelector(".z-1000") as HTMLElement;
    fireEvent.click(lightbox);
    // open again and click close X
    fireEvent.click(screen.getAllByRole("button", { name: en.social.storyFullscreen })[0]);
    const closeFullscreen = document.querySelector(".z-1000 button[title]") as HTMLElement;
    fireEvent.click(closeFullscreen);
    // open and click img container to close
    fireEvent.click(screen.getAllByRole("button", { name: en.social.storyFullscreen })[0]);
    const lightboxImg = document.querySelector(".z-1000 img") as HTMLElement;
    fireEvent.click(lightboxImg);
    expect(document.querySelector(".z-1000")).not.toBeNull();
    fireEvent.click(lightboxImg.parentElement as HTMLElement);
    expect(document.querySelector(".z-1000")).toBeNull();

    // header close and escape and backdrop
    fireEvent.click(screen.getByRole("button", { name: en.common.close }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
    const overlay = screen.getByRole("img", { name: en.social.storyCardTitle }).closest(".z-999") as HTMLElement;
    fireEvent.click(overlay);
    expect(onClose).toHaveBeenCalledTimes(3);
    fireEvent.click(screen.getByRole("img", { name: en.social.storyCardTitle }));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("renders message story with fallbacks, native share, share fallback, and cancelled share", async () => {
    setupCanvas();
    const onClose = vi.fn();
    const { unmount } = render(
      <StoryCardModal isOpen onClose={onClose} dict={en} type="message" username="sara" />
    );
    await waitFor(() => expect(screen.getByRole("img", { name: en.social.storyCardTitle })).toBeInTheDocument());

    const share = vi.fn().mockResolvedValue(undefined);
    const canShare = vi.fn(() => true);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    Object.defineProperty(navigator, "canShare", { value: canShare, configurable: true });
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.shareToStory) }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(canShare).toHaveBeenCalled();
    unmount();

    // no canShare -> download fallback
    const u2 = render(
      <StoryCardModal isOpen onClose={onClose} dict={en} type="message" username="sara" messageContent="Hello there" replyContent="Hi back" />
    );
    await waitFor(() => expect(screen.getByRole("img", { name: en.social.storyCardTitle })).toBeInTheDocument());
    delete (navigator as unknown as Record<string, unknown>).canShare;
    delete (navigator as unknown as Record<string, unknown>).share;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.shareToStory) }));
    await waitFor(() => expect(clickSpy).toHaveBeenCalled());
    u2.unmount();

    // toBlob throws AbortError synchronously -> ignored (no download)
    setupCanvas({ toBlobThrowAbort: true });
    const clickSpyAbort = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    clickSpyAbort.mockClear();
    const rAbort = render(<StoryCardModal isOpen onClose={onClose} dict={en} type="message" username="sara" />);
    await waitFor(() => expect(screen.getByRole("img", { name: en.social.storyCardTitle })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.shareToStory) }));
    await act(async () => {});
    expect(clickSpyAbort).not.toHaveBeenCalled();
    rAbort.unmount();
  });

  it("handles null blob and blob throw", async () => {
    setupCanvas({ blob: null });
    const { unmount } = render(<StoryCardModal isOpen onClose={vi.fn()} dict={en} type="message" username="sara" />);
    await waitFor(() => expect(screen.getByRole("img", { name: en.social.storyCardTitle })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.shareToStory) }));
    unmount();

    setupCanvas({ toBlobThrow: true });
    render(<StoryCardModal isOpen onClose={vi.fn()} dict={en} type="message" username="sara" />);
    await waitFor(() => expect(screen.getByRole("img", { name: en.social.storyCardTitle })).toBeInTheDocument());
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.shareToStory) }));
    await waitFor(() => expect(clickSpy).toHaveBeenCalled());
  });

  it("returns null when closed or no 2d context; handles missing dataUrl", async () => {
    const r = render(<StoryCardModal isOpen={false} onClose={vi.fn()} dict={en} type="profile" username="u" />);
    expect(r.container).toBeEmptyDOMElement();

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(<StoryCardModal isOpen onClose={vi.fn()} dict={en} type="profile" username="u" />);
    expect(screen.queryByRole("img", { name: en.social.storyCardTitle })).not.toBeInTheDocument();
    expect(screen.getByText(new RegExp(en.common.loading))).toBeInTheDocument();
  });
});

describe("InsightsStoryModal", () => {
  const data = { username: "ahmed", totalVisitors: 1234, uniqueSenders: 56, peakHour: "22:00" } as never;

  beforeEach(() => {
    vi.spyOn(toast, "success").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    delete (navigator as unknown as Record<string, unknown>).canShare;
    delete (navigator as unknown as Record<string, unknown>).share;
  });

  it("draws insights canvas, downloads, shares, lightbox, closes", async () => {
    const { ctx } = setupCanvas();
    const onClose = vi.fn();
    render(<InsightsStoryModal isOpen onClose={onClose} data={data} dict={en} />);
    await waitFor(() => expect(screen.getByRole("img", { name: en.analytics.storyCardTitle })).toBeInTheDocument());
    expect(ctx.fillText).toHaveBeenCalledWith("قول • Oul", 540, 220);

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.downloadImage) }));
    expect(clickSpy).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith(en.analytics.storyDownloadSuccess);

    // native share with files
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    Object.defineProperty(navigator, "canShare", { value: vi.fn(() => true), configurable: true });
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.shareToStory) }));
    await waitFor(() => expect(share).toHaveBeenCalled());

    // fallback download without canShare
    delete (navigator as unknown as Record<string, unknown>).canShare;
    delete (navigator as unknown as Record<string, unknown>).share;
    clickSpy.mockClear();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.shareToStory) }));
    await waitFor(() => expect(clickSpy).toHaveBeenCalled());

    // fullscreen open, download/close buttons, escape, backdrop
    fireEvent.click(screen.getAllByRole("button", { name: en.social.storyFullscreen })[0]);
    expect(document.querySelector(".z-1000")).not.toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: new RegExp(en.social.downloadImage) })[1]);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.querySelector(".z-1000")).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: en.social.storyFullscreen })[0]);
    const lightbox = document.querySelector(".z-1000") as HTMLElement;
    fireEvent.click(lightbox);
    expect(document.querySelector(".z-1000")).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: en.social.storyFullscreen })[0]);
    const img = document.querySelector(".z-1000 img") as HTMLElement;
    fireEvent.click(img);
    expect(document.querySelector(".z-1000")).not.toBeNull();
    fireEvent.click(img.parentElement as HTMLElement);
    expect(document.querySelector(".z-1000")).toBeNull();

    // close button/escape/backdrop
    fireEvent.click(screen.getByRole("button", { name: en.common.close }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
    const overlay = screen.getByRole("img", { name: en.analytics.storyCardTitle }).closest(".z-999") as HTMLElement;
    fireEvent.click(overlay);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("handles toBlob null/throw fallback, closed state, missing ctx", async () => {
    setupCanvas({ blob: null });
    const { unmount } = render(<InsightsStoryModal isOpen onClose={vi.fn()} data={data} dict={en} />);
    await waitFor(() => expect(screen.getByRole("img", { name: en.analytics.storyCardTitle })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.shareToStory) }));
    unmount();

    setupCanvas({ toBlobThrow: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const r2 = render(<InsightsStoryModal isOpen onClose={vi.fn()} data={data} dict={en} />);
    await waitFor(() => expect(screen.getByRole("img", { name: en.analytics.storyCardTitle })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.social.shareToStory) }));
    await waitFor(() => expect(clickSpy).toHaveBeenCalled());
    r2.unmount();

    const r3 = render(<InsightsStoryModal isOpen={false} onClose={vi.fn()} data={data} dict={en} />);
    expect(r3.container).toBeEmptyDOMElement();

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(<InsightsStoryModal isOpen onClose={vi.fn()} data={data} dict={en} />);
    expect(screen.getByText(new RegExp(en.common.loading))).toBeInTheDocument();
  });
});
