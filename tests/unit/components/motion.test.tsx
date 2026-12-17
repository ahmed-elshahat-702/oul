import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import Counter from "@/components/motion/counter";
import CursorGlow from "@/components/motion/cursor-glow";
import Magnetic from "@/components/motion/magnetic";
import Marquee from "@/components/motion/marquee";
import Reveal from "@/components/motion/reveal";
import ScrollProgress from "@/components/motion/scroll-progress";
import Tilt from "@/components/motion/tilt";
import MessageStage from "@/components/landing/message-stage";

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

function mockIntersectionObserver() {
  const callbacks: Array<(entries: Partial<IntersectionObserverEntry>[]) => void> = [];
  class IO {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = vi.fn(() => []);
    root = null;
    rootMargin = "";
    thresholds: number[] = [];
    constructor(cb: (entries: Partial<IntersectionObserverEntry>[]) => void) {
      callbacks.push(cb);
    }
  }
  vi.stubGlobal("IntersectionObserver", IO);
  return callbacks;
}

describe("Counter", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    setMatchMedia(() => false);
  });

  it("animates when intersecting (normal motion)", () => {
    let now = 0;
    let rafId = 0;
    const callbacks: Array<(t: number) => void> = [];
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      callbacks.push(cb);
      return ++rafId;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const ioCallbacks = mockIntersectionObserver();

    render(<Counter value={42} duration={100} prefix="$" suffix="+" locale="en" className="c" />);
    expect(screen.getByText("$0+")).toBeInTheDocument();
    const cb = ioCallbacks[0];
    act(() => cb([{ isIntersecting: false }]));
    act(() => cb([{ isIntersecting: true }]));
    // first tick
    now = 100;
    act(() => callbacks.shift()!(100));
    expect(screen.getByLabelText("$42+")).toBeInTheDocument();
    // second observer callback ignored since started
    act(() => cb([{ isIntersecting: true }]));
    expect(screen.getByText("$42+")).toBeInTheDocument();
  });

  it("uses reduced-motion value and Arabic locale", () => {
    setMatchMedia((q) => q.includes("reduce"));
    let rafCb: FrameRequestCallback | null = null;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { rafCb = cb; return 1; });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    render(<Counter value={12.345} decimals={1} locale="ar" />);
    act(() => rafCb && rafCb(0));
    expect(screen.getByLabelText("12.345")).toBeInTheDocument();
  });
});

describe("CursorGlow", () => {
  afterEach(() => {
    setMatchMedia(() => false);
    vi.unstubAllGlobals();
  });

  it("follows mouse pointer and hides on leave", () => {
    let rafCb: FrameRequestCallback | null = null;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { rafCb = cb; return 1; });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const { container } = render(
      <div data-testid="parent"><CursorGlow /></div>
    );
    const parent = screen.getByTestId("parent");
    parent.getBoundingClientRect = () => ({ left: 5, top: 10, width: 100, height: 100, right: 105, bottom: 110, x: 5, y: 10, toJSON: () => ({}) }) as DOMRect;
    const glow = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    fireEvent.pointerMove(parent, { pointerType: "touch", clientX: 20, clientY: 30 });
    expect(rafCb).toBeNull();
    fireEvent.pointerMove(parent, { pointerType: "mouse", clientX: 25, clientY: 40 });
    expect(rafCb).not.toBeNull();
    act(() => rafCb!(0));
    expect(glow.style.opacity).toBe("1");
    expect(glow.style.getPropertyValue("--px")).toBe("20px");
    fireEvent.pointerLeave(parent);
    expect(glow.style.opacity).toBe("0");
  });

  it("does nothing in reduced motion", () => {
    setMatchMedia((q) => q.includes("reduce"));
    const raf = vi.fn();
    vi.stubGlobal("requestAnimationFrame", raf);
    const { container } = render(<div><CursorGlow /></div>);
    fireEvent.pointerMove(container.firstElementChild as HTMLElement, { pointerType: "mouse", clientX: 1, clientY: 1 });
    expect(raf).not.toHaveBeenCalled();
  });
});

describe("Magnetic", () => {
  afterEach(() => { setMatchMedia(() => false); });
  it("moves on mouse pointer and resets on leave; ignores touch and reduced motion", () => {
    const { container } = render(<Magnetic strength={5}><button>x</button></Magnetic>);
    const el = container.firstElementChild as HTMLElement;
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    fireEvent.pointerMove(el, { pointerType: "mouse", clientX: 75, clientY: 50 });
    expect(el.style.getPropertyValue("--mx")).toBe("2.5px");
    expect(el.style.getPropertyValue("--my")).toBe("0.0px");
    fireEvent.pointerLeave(el);
    expect(el.style.getPropertyValue("--mx")).toBe("0px");
    fireEvent.pointerMove(el, { pointerType: "touch", clientX: 75, clientY: 50 });
    expect(el.style.getPropertyValue("--mx")).toBe("0px");
    setMatchMedia((q) => q.includes("reduce"));
    fireEvent.pointerMove(el, { pointerType: "mouse", clientX: 75, clientY: 50 });
    expect(el.style.getPropertyValue("--mx")).toBe("0px");
  });
});

describe("Marquee", () => {
  it("renders duplicate content with mask and reverse options", () => {
    const { container, rerender } = render(<Marquee speed={10}><span>hi</span></Marquee>);
    expect(screen.getAllByText("hi")).toHaveLength(2);
    expect(container.firstElementChild).toHaveStyle({ maskImage: expect.stringContaining("linear-gradient") });
    rerender(<Marquee speed={5} reverse fade={false}><span>hi</span></Marquee>);
    expect(container.querySelector(".marquee-reverse")).not.toBeNull();
    expect(container.firstElementChild?.getAttribute("style")).toBe("");
  });
});

describe("Reveal", () => {
  afterEach(() => { vi.unstubAllGlobals(); setMatchMedia(() => false); vi.useRealTimers(); });

  it("reveals when intersecting, hides again when once=false", () => {
    vi.useFakeTimers();
    const ioCallbacks = mockIntersectionObserver();
    render(<Reveal as="section" id="s" role="region" aria-label="r" delay={100} y={10} once={false} className="x"><span>content</span></Reveal>);
    const el = screen.getByRole("region", { name: "r" });
    expect(el).toHaveAttribute("data-visible", "false");
    expect(el).toHaveAttribute("id", "s");
    const cb = ioCallbacks[0];
    act(() => cb([{ isIntersecting: false, target: el }]));
    act(() => cb([{ isIntersecting: true, target: el }]));
    expect(el).toHaveAttribute("data-visible", "true");
    act(() => cb([{ isIntersecting: false, target: el }]));
    expect(el).toHaveAttribute("data-visible", "false");
    act(() => { vi.advanceTimersByTime(1800); });
    expect(el).toHaveAttribute("data-visible", "true");
  });

  it("reveals immediately under reduced motion", () => {
    setMatchMedia((q) => q.includes("reduce"));
    let rafCb: FrameRequestCallback | null = null;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { rafCb = cb; return 1; });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    render(<Reveal><span>kid</span></Reveal>);
    act(() => rafCb && rafCb(0));
    expect(screen.getByText("kid").closest(".reveal")).toHaveAttribute("data-visible", "true");
  });
});

describe("ScrollProgress", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  it("updates scale and opacity on scroll/resize", () => {
    let rafCb: FrameRequestCallback | null = null;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { rafCb = cb; return 1; });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    Object.defineProperty(window, "innerHeight", { value: 500, configurable: true });
    Object.defineProperty(document.documentElement, "scrollHeight", { value: 1500, configurable: true });
    Object.defineProperty(window, "scrollY", { value: 100, configurable: true });
    const { container } = render(<ScrollProgress />);
    const node = container.firstElementChild as HTMLElement;
    expect(node.style.transform).toBe("scaleX(0.1)");
    expect(node.style.opacity).toBe("1");
    fireEvent.scroll(window);
    expect(rafCb).not.toBeNull();
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    act(() => rafCb!(0));
    expect(node.style.opacity).toBe("0");
    Object.defineProperty(window, "scrollY", { value: 2000, configurable: true });
    fireEvent.resize(window);
    act(() => rafCb!(0));
    expect(node.style.transform).toBe("scaleX(1)");
  });
});

describe("Tilt", () => {
  afterEach(() => { setMatchMedia(() => false); });
  it("tilts with pointer, supports glare, ignores touch/reduced", () => {
    const { container } = render(<Tilt max={10} glare><div>card</div></Tilt>);
    const el = container.firstElementChild as HTMLElement;
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    fireEvent.pointerMove(el, { pointerType: "mouse", clientX: 75, clientY: 25 });
    expect(el.style.getPropertyValue("--rx")).toBe("5.00deg");
    expect(el.style.getPropertyValue("--ry")).toBe("5.00deg");
    expect(el.style.getPropertyValue("--glare-x")).toBe("75.0%");
    fireEvent.pointerLeave(el);
    expect(el.style.getPropertyValue("--rx")).toBe("0deg");
    fireEvent.pointerMove(el, { pointerType: "touch", clientX: 10, clientY: 10 });
    expect(el.style.getPropertyValue("--ry")).toBe("0deg");
    setMatchMedia((q) => q.includes("reduce"));
    fireEvent.pointerMove(el, { pointerType: "mouse", clientX: 75, clientY: 25 });
    expect(el.style.getPropertyValue("--ry")).toBe("0deg");
  });
});

describe("MessageStage", () => {
  afterEach(() => { vi.useRealTimers(); setMatchMedia(() => false); });

  const messages = [
    { text: "Hi", reply: "Hello", clue: "Chrome", time: "now", trust: "90" },
    { text: "Yo", reply: "Hey", clue: "Safari", time: "1m", trust: "80" },
  ];
  const labels = { anonymous: "Anon", publicReply: "Reply", clue: "Clue", next: "Next", stage: "Stage" };

  it("types message, reveals reply, auto advances, and manual next works", () => {
    vi.useFakeTimers();
    setMatchMedia(() => false);
    render(<MessageStage messages={messages} labels={labels} locale="ar" />);
    expect(screen.getByText("مشفّر من الطرفين")).toBeInTheDocument();
    expect(screen.getByText("مجهول")).toBeInTheDocument();
    expect(screen.getByLabelText(/Stage: Hi/)).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(520 + 22 + 420); });
    expect(screen.getByText("Hello")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(7200); });
    expect(screen.getByLabelText(/Stage: Yo/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByLabelText(/Stage: Hi/)).toBeInTheDocument();
  });

  it("shows full message and reply immediately with reduced motion", () => {
    setMatchMedia((q) => q.includes("reduce"));
    render(<MessageStage messages={messages} labels={labels} locale="en" />);
    expect(screen.getByText("Hi")).toBeInTheDocument();
    expect(screen.getByText("End-to-end")).toBeInTheDocument();
  });
});
