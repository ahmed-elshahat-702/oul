import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import {
  Badge,
  BrandMark,
  Button,
  Card,
  CardHairline,
  CardHeader,
  CardEyebrow,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Input,
  Textarea,
  Select,
  Label,
  EmptyState,
  PageHeader,
} from "@/components/ui";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import LocaleSwitcher from "@/components/ui/locale-switcher";
import { ToastProvider, useToast, toast as toastEmitter } from "@/components/ui/toast";
import { CopyButtonClient } from "@/components/copy-button";
import CustomPromptBanner from "@/components/custom-prompt-banner";
import InboxRefreshButton from "@/components/inbox-refresh-button";
import SWRegister from "@/components/sw-register";

const router = vi.hoisted(() => ({ refresh: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("UI primitives", () => {
  it("renders Badge variants and forwards props", () => {
    render(<Badge variant="success" className="x" data-testid="b">ok</Badge>);
    const el = screen.getByTestId("b");
    expect(el).toHaveTextContent("ok");
    expect(el).toHaveClass("x");
    render(<Badge>default</Badge>);
    expect(screen.getByText("default")).toBeInTheDocument();
  });

  it("renders BrandMark with and without label", () => {
    const { container } = render(<BrandMark size="lg" className="c" />);
    const root = container.firstElementChild!;
    expect(root).toHaveAttribute("aria-hidden", "true");
    expect(root).toHaveClass("c");
    render(<BrandMark label="Oul" size="sm" />);
    expect(screen.getByRole("img", { name: "Oul" })).toBeInTheDocument();
  });

  it("renders Button variants/sizes and forwards ref", () => {
    const ref = React.createRef<HTMLButtonElement>();
    render(<Button ref={ref} variant="danger" size="icon" aria-label="del" />);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
    expect(screen.getByRole("button", { name: "del" })).toBeInTheDocument();
  });

  it("renders Card compound components", () => {
    const { container } = render(
      <Card glass className="cc">
        <CardHairline />
        <CardHeader><CardEyebrow>eye</CardEyebrow><CardTitle>title</CardTitle><CardDescription>desc</CardDescription></CardHeader>
        <CardContent>content</CardContent>
        <CardFooter>footer</CardFooter>
      </Card>
    );
    expect(screen.getByText("eye")).toBeInTheDocument();
    expect(screen.getByText("title").tagName).toBe("H3");
    expect(screen.getByText("desc").tagName).toBe("P");
    expect(screen.getByText("content")).toBeInTheDocument();
    expect(screen.getByText("footer")).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass("oul-glass", "cc");
    render(<Card>plain</Card>);
    expect(screen.getByText("plain")).toBeInTheDocument();
  });

  it("renders form field primitives and forwards refs", () => {
    const iRef = React.createRef<HTMLInputElement>();
    const tRef = React.createRef<HTMLTextAreaElement>();
    const sRef = React.createRef<HTMLSelectElement>();
    render(
      <div>
        <Label htmlFor="i">Name</Label>
        <Input id="i" ref={iRef} className="ic" />
        <Textarea ref={tRef} aria-label="ta" />
        <Select ref={sRef} aria-label="sel"><option value="a">A</option></Select>
      </div>
    );
    expect(screen.getByLabelText("Name")).toBe(iRef.current);
    expect(iRef.current).toHaveClass("ic");
    expect(tRef.current).toBe(screen.getByLabelText("ta"));
    expect(sRef.current).toBe(screen.getByLabelText("sel"));
  });

  it("renders EmptyState with icon, description, action", () => {
    render(<EmptyState icon={<span>ic</span>} title="Nothing" description="none here" action={<button>go</button>} />);
    expect(screen.getByText("Nothing")).toBeInTheDocument();
    expect(screen.getByText("none here")).toBeInTheDocument();
    expect(screen.getByText("ic")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "go" })).toBeInTheDocument();
    render(<EmptyState title="Only" />);
    expect(screen.getByText("Only")).toBeInTheDocument();
  });

  it("renders PageHeader variants", () => {
    render(
      <PageHeader
        eyebrow="Eyebrow"
        title="Title"
        description="Desc"
        icon={<span>I</span>}
        action={<button>act</button>}
      />
    );
    expect(screen.getByRole("heading", { level: 1, name: "Title" })).toBeInTheDocument();
    expect(screen.getByText("Eyebrow")).toBeInTheDocument();
    expect(screen.getByText("Desc")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "act" })).toBeInTheDocument();
    render(<PageHeader eyebrow="NoIcon" title="T2" />);
    expect(screen.getByText("NoIcon")).toBeInTheDocument();
  });
});

describe("ConfirmDialog", () => {
  it("renders nothing when closed", () => {
    const { container } = render(
      <ConfirmDialog isOpen={false} title="t" description="d" onConfirm={vi.fn()} onCancel={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("renders portal content, confirms, cancels, escape closes", async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const { rerender } = render(
      <ConfirmDialog isOpen title="Sure?" description="really" confirmLabel="Yes" cancelLabel="No" onConfirm={onConfirm} onCancel={onCancel} />
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Sure?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Yes" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "No" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onCancel).toHaveBeenCalledTimes(2);

    rerender(<ConfirmDialog isOpen title="Sure?" description="really" isLoading isDestructive={false} onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.getByRole("button", { name: "…" })).toBeDisabled();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});

describe("LocaleSwitcher", () => {
  it("switches locale and sets cookie, active button does nothing", async () => {
    document.cookie = "locale=; path=/; max-age=0";
    render(<LocaleSwitcher currentLocale="en" />);
    const ar = screen.getByRole("button", { name: "العربية" });
    const en = screen.getByRole("button", { name: "English" });
    expect(en).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(en);
    expect(router.refresh).not.toHaveBeenCalled();
    await userEvent.click(ar);
    await waitFor(() => expect(router.refresh).toHaveBeenCalledTimes(1));
    expect(document.cookie).toContain("locale=ar");
  });
});

function ToastHarness() {
  const t = useToast();
  return (
    <div>
      <button onClick={() => t.success("saved")}>success</button>
      <button onClick={() => t.error("oops")}>error</button>
      <button onClick={() => t.info("fyi")}>info</button>
      <button onClick={() => t.warning("careful")}>warning</button>
      <button onClick={() => t.info("custom", 0)}>show</button>
      <button onClick={() => toastEmitter.success("global")}>global</button>
    </div>
  );
}

describe("Toast", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("shows, auto-dismisses, and closes toasts; supports global emitter", () => {
    render(<ToastProvider><ToastHarness /></ToastProvider>);
    expect(screen.getByRole("region", { name: "Notifications" })).toBeInTheDocument();
    fireEvent.click(screen.getByText("success"));
    expect(screen.getByText("saved")).toBeInTheDocument();
    fireEvent.click(screen.getByText("error"));
    expect(screen.getByText("oops")).toBeInTheDocument();
    fireEvent.click(screen.getByText("info"));
    fireEvent.click(screen.getByText("warning"));
    fireEvent.click(screen.getByText("show"));
    fireEvent.click(screen.getByRole("button", { name: "global" }));
    expect(screen.getByText("custom")).toBeInTheDocument();
    expect(screen.getAllByText("global").some((n) => n.tagName === "SPAN")).toBe(true);

    const closeBtns = screen.getAllByRole("button", { name: "Close notification" });
    fireEvent.click(closeBtns[0]);
    expect(screen.queryByText("saved")).not.toBeInTheDocument();

    act(() => { vi.advanceTimersByTime(4000); });
    expect(screen.queryByText("oops")).not.toBeInTheDocument();
    expect(screen.getByText("custom")).toBeInTheDocument();
  });

  it("uses Arabic styling labels and falls back without provider", () => {
    document.documentElement.lang = "ar";
    render(<ToastProvider><ToastHarness /></ToastProvider>);
    expect(screen.getByRole("region", { name: "الإشعارات" })).toBeInTheDocument();
    fireEvent.click(screen.getByText("success"));
    expect(screen.getByRole("button", { name: "إغلاق الإشعار" })).toBeInTheDocument();
    document.documentElement.lang = "en";

    const standalone = render(<ToastHarness />);
    const successButtons = standalone.getAllByRole("button", { name: "success" });
    fireEvent.click(successButtons[successButtons.length - 1]);
  });
});

describe("CopyButtonClient", () => {
  it("copies text and resets", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<CopyButtonClient text="hello" label="Copy" copiedLabel="Copied" />);
    fireEvent.click(screen.getByRole("button"));
    await act(async () => { await Promise.resolve(); });
    expect(writeText).toHaveBeenCalledWith("hello");
    expect(screen.getByText("Copied")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(2100); });
    expect(screen.getByText("Copy")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("falls back to execCommand on clipboard failure", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockRejectedValue(new Error("no"));
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const execCommand = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", { value: execCommand, configurable: true });
    render(<CopyButtonClient text="fallback" label="Copy" copiedLabel="Copied" />);
    fireEvent.click(screen.getByRole("button"));
    await act(async () => { await Promise.resolve(); });
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(screen.getByText("Copied")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(2100); });
    vi.useRealTimers();
  });
});

describe("CustomPromptBanner", () => {
  it("renders nothing for blank prompt", () => {
    const { container } = render(<CustomPromptBanner promptText="   " titleLabel="t" subtitleLabel="s" />);
    expect(container).toBeEmptyDOMElement();
  });
  it("renders prompt content and strips emoji", () => {
    render(<CustomPromptBanner promptText="Say hi" titleLabel="Prompt" subtitleLabel="💬 Sub text" />);
    expect(screen.getByText(/Say hi/)).toBeInTheDocument();
    expect(screen.getByText("Prompt")).toBeInTheDocument();
    expect(screen.getByText("Sub text")).toBeInTheDocument();
  });
});

describe("InboxRefreshButton", () => {
  it("refreshes on click", async () => {
    render(<InboxRefreshButton refreshLabel="Refresh" refreshedLabel="Refreshed" />);
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(screen.getByText("Refresh")).toBeInTheDocument();
  });
});

describe("SWRegister", () => {
  it("registers service worker and logs failures", async () => {
    const register = vi.fn().mockRejectedValue(new Error("fail"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    Object.defineProperty(navigator, "serviceWorker", { value: { register }, configurable: true });
    render(<SWRegister />);
    await waitFor(() => expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/" }));
    await waitFor(() => expect(warn).toHaveBeenCalled());
  });
});
