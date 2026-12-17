import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, waitFor, within } from "@testing-library/react";
import { dictionaries } from "@/tests/helpers/dictionaries";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: (props: { src: string; alt: string }) => <img src={props.src} alt={props.alt} />,
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode } & Record<string, unknown>) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));
vi.mock("@/components/push-notification-toggle", () => ({ default: () => <div data-testid="push-toggle" /> }));
vi.mock("@/components/install-prompt", () => ({ default: () => <div data-testid="install-prompt" /> }));
vi.mock("@/components/theme-picker", () => ({ default: ({ initialTheme }: { initialTheme: string }) => <div data-testid="theme-picker">{initialTheme}</div> }));
vi.mock("@/components/custom-prompt-manager", () => ({
  default: ({ initialPrompt, username }: { initialPrompt?: string; username?: string }) => (
    <div data-testid="prompt-manager">{username}:{initialPrompt ?? ""}</div>
  ),
}));

const fns = vi.hoisted(() => ({
  updateProfile: vi.fn(),
  updateUsername: vi.fn(),
  uploadAvatar: vi.fn(),
  restoreGoogleAvatar: vi.fn(),
  removeAvatar: vi.fn(),
  updatePrivacySettings: vi.fn(),
  addWordFilter: vi.fn(),
  deleteWordFilter: vi.fn(),
  unblockSender: vi.fn(),
  checkUsernameAvailable: vi.fn(),
}));
vi.mock("@/actions/settings", () => ({
  updateProfile: fns.updateProfile,
  updateUsername: fns.updateUsername,
  uploadAvatar: fns.uploadAvatar,
  restoreGoogleAvatar: fns.restoreGoogleAvatar,
  removeAvatar: fns.removeAvatar,
  updatePrivacySettings: fns.updatePrivacySettings,
  addWordFilter: fns.addWordFilter,
  deleteWordFilter: fns.deleteWordFilter,
  unblockSender: fns.unblockSender,
}));
vi.mock("@/actions/users", () => ({ checkUsernameAvailable: fns.checkUsernameAvailable }));

import SettingsClient from "@/components/settings-client";
import { toast } from "@/components/ui/toast";

const en = dictionaries.en as unknown as import("@/i18n/get-dictionary").Dictionary;
const ar = dictionaries.ar as unknown as import("@/i18n/get-dictionary").Dictionary;

function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: "u1",
    username: "ahmed",
    email: "ahmed@example.com",
    avatarUrl: null,
    bio: null,
    privacySettings: null,
    createdAt: "2024-05-10T00:00:00.000Z",
    canChangeUsername: false,
    daysUntilUsernameChange: 12,
    hasGoogleAvatar: false,
    googleAvatarUrl: null,
    ...overrides,
  } as never;
}

const wordFilters = [{ id: "w1", word: "spam", createdAt: "2025-01-01T00:00:00.000Z" }];
const blockedSenders = [
  { id: "b1", fingerprint: "abcdef1234567890", createdAt: "2025-02-01T00:00:00.000Z" },
];

function setup(props: Partial<React.ComponentProps<typeof SettingsClient>> = {}) {
  return render(
    <SettingsClient
      dict={en}
      user={makeUser()}
      wordFilters={wordFilters}
      blockedSenders={blockedSenders}
      locale="en"
      {...props}
    />
  );
}

function makeFile(name: string, type: string, size = 100) {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("SettingsClient", () => {
  beforeEach(() => {
    Object.values(fns).forEach((fn) => fn.mockReset());
    vi.spyOn(toast, "success").mockImplementation(() => {});
    vi.spyOn(toast, "error").mockImplementation(() => {});
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("renders profile tab with header, preview link, tabs, counts, account info and Arabic date", () => {
    const { unmount } = setup();
    expect(screen.getByRole("heading", { level: 1, name: en.settings.title })).toBeInTheDocument();
    expect(screen.getByText(en.settings.previewProfile)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: new RegExp(en.settings.previewProfile) })).toHaveAttribute("href", "/ahmed");
    expect(screen.getByRole("tab", { name: new RegExp(en.settings.filtersTab) })).toHaveTextContent("1");
    expect(screen.getByRole("tab", { name: new RegExp(en.settings.blockedTab) })).toHaveTextContent("1");
    expect(screen.getByText("ahmed@example.com")).toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.getByTestId("theme-picker")).toHaveTextContent("default");
    expect(screen.getByTestId("prompt-manager")).toHaveTextContent("ahmed:");
    expect(screen.getByText(/May 10, 2024/)).toBeInTheDocument();
    unmount();

    const r = setup({
      locale: "ar",
      user: makeUser({ privacySettings: { theme: "sunset", activePrompt: "Q?" }, avatarUrl: "https://a/b.png" }),
    });
    expect(screen.getByTestId("theme-picker")).toHaveTextContent("sunset");
    expect(screen.getByTestId("prompt-manager")).toHaveTextContent("ahmed:Q?");
    expect(screen.getByRole("img", { name: "ahmed" })).toHaveAttribute("src", "https://a/b.png");
    expect(r.container.querySelector("img")).toBeInTheDocument();
  });

  it("edits and submits bio with translation fallbacks", async () => {
    setup({ user: makeUser({ bio: "old bio" }) });
    const textarea = screen.getByLabelText(en.settings.bio);
    expect(screen.queryByText(en.settings.unsavedChanges)).not.toBeInTheDocument();
    fireEvent.change(textarea, { target: { value: "new bio" } });
    expect(screen.getByText(en.settings.unsavedChanges)).toBeInTheDocument();
    expect(screen.getByText("7/300")).toBeInTheDocument();
    const save = screen.getByRole("button", { name: en.settings.saveProfile });
    expect(save).not.toBeDisabled();

    fns.updateProfile.mockResolvedValueOnce({ success: true });
    await act(async () => { fireEvent.click(save); });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.settings.profileUpdated));
    expect(fns.updateProfile).toHaveBeenCalled();

    fns.updateProfile.mockResolvedValueOnce({ error: "bioTooLong" });
    await act(async () => { fireEvent.click(save); });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.settings.bioTooLong));

    fns.updateProfile.mockResolvedValueOnce({ error: "usernameTaken" });
    await act(async () => { fireEvent.click(save); });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.auth.usernameTaken));

    fns.updateProfile.mockResolvedValueOnce({ error: "unknownKey" });
    await act(async () => { fireEvent.click(save); });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));

    // >280 chars warning class and no result branch
    fireEvent.change(textarea, { target: { value: "x".repeat(285) } });
    expect(screen.getByText("285/300").className).toContain("text-warning");
  });

  it("validates and uploads avatar, restores Google avatar and removes avatar", async () => {
    const restoreMock = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    const r1 = setup({
      user: makeUser({
        hasGoogleAvatar: true,
        googleAvatarUrl: "https://google/avatar.png",
        avatarUrl: null,
      }),
    });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).not.toBeNull();

    // avatar role button keyboard triggers click
    const avatarBtn = screen.getByTitle(en.settings.changeAvatar);
    fireEvent.keyDown(avatarBtn, { key: "Enter" });
    expect(restoreMock).toHaveBeenCalled();
    fireEvent.keyDown(avatarBtn, { key: "a" });
    fireEvent.click(avatarBtn);

    // no file -> noop
    fireEvent.change(input, { target: { files: [] } });
    expect(URL.createObjectURL).not.toHaveBeenCalled();

    // too large
    const big = makeFile("big.png", "image/png", 6 * 1024 * 1024);
    fireEvent.change(input, { target: { files: [big] } });
    expect(toast.error).toHaveBeenCalledWith(en.settings.fileTooLarge);

    // invalid type
    const bad = makeFile("bad.txt", "text/plain");
    fireEvent.change(input, { target: { files: [bad] } });
    expect(toast.error).toHaveBeenCalledWith(en.settings.invalidFileType);

    // valid selection + cancel
    const good = makeFile("good.png", "image/png", 2048);
    fireEvent.change(input, { target: { files: [good] } });
    expect(screen.getByText("good.png")).toBeInTheDocument();
    expect(screen.getByText("2 KB")).toBeInTheDocument();
    expect(screen.getByText(en.settings.newImage)).toBeInTheDocument();
    expect(URL.createObjectURL).toHaveBeenCalledWith(good);
    expect(screen.getByRole("img", { name: "ahmed" })).toHaveAttribute("src", "blob:preview");
    fireEvent.click(screen.getByRole("button", { name: en.common.cancel }));
    expect(screen.queryByText("good.png")).not.toBeInTheDocument();

    // valid selection + upload success with url
    fireEvent.change(input, { target: { files: [good] } });
    fns.uploadAvatar.mockResolvedValueOnce({ success: true, data: { avatarUrl: "https://cdn/new.png" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.uploadAvatar })); });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.settings.avatarUploaded));
    expect(screen.getByRole("img", { name: "ahmed" })).toHaveAttribute("src", "https://cdn/new.png");

    // select + upload success without avatarUrl -> falls back to preview url
    fireEvent.change(input, { target: { files: [good] } });
    fns.uploadAvatar.mockResolvedValueOnce({ success: true, data: {} });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.uploadAvatar })); });
    await waitFor(() => expect(screen.getByRole("img", { name: "ahmed" })).toHaveAttribute("src", "blob:preview"));

    // upload error paths
    fireEvent.change(input, { target: { files: [good] } });
    fns.uploadAvatar.mockResolvedValueOnce({ error: "storageUnavailable" });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.uploadAvatar })); });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.settings.storageUnavailable));

    fns.uploadAvatar.mockResolvedValueOnce({ error: "usernameInvalid" });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.uploadAvatar })); });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.auth.usernameInvalid));

    fns.uploadAvatar.mockResolvedValueOnce({});
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.uploadAvatar })); });
    fireEvent.click(screen.getByRole("button", { name: en.common.cancel }));

    // restore google avatar with data url
    fns.restoreGoogleAvatar.mockResolvedValueOnce({ success: true, data: { avatarUrl: "https://google/restored.png" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.useGoogleAvatar })); });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.settings.googleAvatarRestored));
    expect(screen.getByRole("img", { name: "ahmed" })).toHaveAttribute("src", "https://google/restored.png");

    // restore google without data -> fallback googleAvatarUrl
    fns.restoreGoogleAvatar.mockResolvedValueOnce({ success: true, data: {} });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.useGoogleAvatar })); });
    await waitFor(() => expect(screen.getByRole("img", { name: "ahmed" })).toHaveAttribute("src", "https://google/avatar.png"));

    // restore error
    fns.restoreGoogleAvatar.mockResolvedValueOnce({ error: "noGoogleAvatarFound" });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.useGoogleAvatar })); });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.settings.noGoogleAvatarFound));

    // restore success but no url at all
    r1.unmount();
    const r2 = setup({ user: makeUser({ hasGoogleAvatar: true, googleAvatarUrl: null, avatarUrl: "https://a/b.png" }) });
    fns.restoreGoogleAvatar.mockResolvedValueOnce({ success: true, data: {} });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.useGoogleAvatar })); });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.settings.googleAvatarRestored));

    // remove avatar success
    fns.removeAvatar.mockResolvedValueOnce({ success: true });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.removeAvatar })); });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.settings.avatarRemoved));
    expect(screen.getByText("A")).toBeInTheDocument();

    // remove avatar failure
    r2.unmount();
    const r3 = setup({ user: makeUser({ avatarUrl: "https://a/b.png" }) });
    fns.removeAvatar.mockResolvedValueOnce({ success: false });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.removeAvatar })); });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
    r3.unmount();
  });

  it("shows username cooldown state and disabled username controls", () => {
    setup({ user: makeUser({ canChangeUsername: false, daysUntilUsernameChange: 5 }) });
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.settings.changeUsername) }));
    expect(screen.getByText(en.settings.usernameCooldown.replace("{days}", "5"))).toBeInTheDocument();
    expect(screen.getByLabelText(en.auth.chooseUsername)).toBeDisabled();
    expect(screen.getByRole("button", { name: en.settings.changeUsername })).toBeDisabled();
    expect(screen.queryByText(en.settings.usernameNotice)).not.toBeInTheDocument();
  });

  it("debounces username availability checks and confirms username change", async () => {
    vi.useFakeTimers();
    const r1 = setup({ user: makeUser({ canChangeUsername: true }) });
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.settings.changeUsername) }));
    expect(screen.getByText(en.settings.usernameNotice)).toBeInTheDocument();
    const input = screen.getByLabelText(en.auth.chooseUsername);

    // same/empty -> no feedback
    fireEvent.change(input, { target: { value: "" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(450); });
    expect(screen.queryByText(en.auth.usernameInvalid)).not.toBeInTheDocument();

    // invalid
    fireEvent.change(input, { target: { value: "ab" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(450); });
    expect(screen.getByText(en.auth.usernameInvalid)).toBeInTheDocument();
    expect(fns.checkUsernameAvailable).not.toHaveBeenCalled();

    // available
    fns.checkUsernameAvailable.mockResolvedValueOnce({ available: true });
    fireEvent.change(input, { target: { value: "new_user" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(450); });
    expect(fns.checkUsernameAvailable).toHaveBeenCalledWith("new_user");
    expect(screen.getByText(en.auth.usernameAvailable)).toBeInTheDocument();
    expect(screen.getByText("oul.me/new_user")).toBeInTheDocument();
    const changeBtn = screen.getByRole("button", { name: en.settings.changeUsername });
    expect(changeBtn).not.toBeDisabled();

    // open confirm, cancel
    fireEvent.click(changeBtn);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.cancel }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // confirm success
    fireEvent.click(changeBtn);
    fns.updateUsername.mockResolvedValueOnce({ success: true });
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.settings.changeUsername }));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fns.updateUsername).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith(en.settings.usernameUpdated);
    expect(screen.getByText(en.settings.usernameCooldown.replace("{days}", "30"))).toBeInTheDocument();
    expect(screen.getByLabelText(en.auth.chooseUsername)).toBeDisabled();

    r1.unmount();
    vi.useRealTimers();

    // taken state in a fresh render with real timers
    fns.checkUsernameAvailable.mockResolvedValueOnce({ available: false });
    const r = setup({ user: makeUser({ canChangeUsername: true }) });
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.settings.changeUsername) }));
    fireEvent.change(screen.getByLabelText(en.auth.chooseUsername), { target: { value: "taken_one" } });
    await waitFor(() => expect(screen.getByText(en.auth.usernameTaken)).toBeInTheDocument(), { timeout: 1500 });

    // confirm error path
    fns.checkUsernameAvailable.mockResolvedValueOnce({ available: true });
    fireEvent.change(screen.getByLabelText(en.auth.chooseUsername), { target: { value: "error_one" } });
    await waitFor(() => expect(screen.getByText(en.auth.usernameAvailable)).toBeInTheDocument(), { timeout: 1500 });
    fireEvent.click(screen.getByRole("button", { name: en.settings.changeUsername }));
    fns.updateUsername.mockResolvedValueOnce({ error: "sameUsername" });
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.settings.changeUsername }));
    });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.settings.sameUsername));
    r.unmount();
  });

  it("adds, validates and deletes word filters", async () => {
    setup();
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.settings.filtersTab) }));
    expect(screen.getByText("spam")).toBeInTheDocument();
    expect(screen.getAllByText(en.settings.currentBlockedWords.replace("{count}", "1")).length).toBeGreaterThan(0);
    const input = screen.getByPlaceholderText(en.settings.addWordPlaceholder);
    const addBtn = screen.getByRole("button", { name: en.settings.addWord });
    expect(addBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: "badword" } });
    fns.addWordFilter.mockResolvedValueOnce({ success: true });
    await act(async () => { fireEvent.click(addBtn); });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.settings.wordAdded));
    expect(input).toHaveValue("");

    fireEvent.change(input, { target: { value: "dup" } });
    fns.addWordFilter.mockResolvedValueOnce({ error: "wordAlreadyExists" });
    await act(async () => { fireEvent.click(addBtn); });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.settings.wordAlreadyExists));

    fireEvent.change(input, { target: { value: "foo" } });
    fns.addWordFilter.mockResolvedValueOnce({ error: "authKey" });
    await act(async () => { fireEvent.click(addBtn); });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));

    // delete cancel
    fireEvent.click(screen.getByRole("button", { name: "Delete spam" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.cancel }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // delete success
    fireEvent.click(screen.getByRole("button", { name: "Delete spam" }));
    fns.deleteWordFilter.mockResolvedValueOnce({ success: true });
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.delete }));
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.settings.wordDeleted));
    expect(fns.deleteWordFilter).toHaveBeenCalledWith("w1");

    // delete failure
    fireEvent.click(screen.getByRole("button", { name: "Delete spam" }));
    fns.deleteWordFilter.mockResolvedValueOnce({ success: false });
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.delete }));
    });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
  });

  it("renders empty word filter and blocked sender states", () => {
    setup({ wordFilters: [], blockedSenders: [] });
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.settings.filtersTab) }));
    expect(screen.getByText(en.settings.noWordFilters)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.settings.blockedTab) }));
    expect(screen.getByText(en.settings.noBlockedSenders)).toBeInTheDocument();
  });

  it("toggles privacy switch and saves privacy settings", async () => {
    setup();
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.settings.privacyTab) }));
    const sw = screen.getByRole("switch", { name: en.settings.acceptMessages });
    expect(sw).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(en.settings.enabled)).toBeInTheDocument();
    fireEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText(en.settings.disabled)).toBeInTheDocument();
    fireEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("push-toggle")).toBeInTheDocument();
    expect(screen.getByTestId("install-prompt")).toBeInTheDocument();

    fns.updatePrivacySettings.mockResolvedValueOnce({ success: true });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.savePrivacy })); });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.settings.privacyUpdated));

    fns.updatePrivacySettings.mockResolvedValueOnce({ success: false });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: en.settings.savePrivacy })); });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));
  });

  it("lists blocked senders and unblocks with confirmation", async () => {
    setup();
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(en.settings.blockedTab) }));
    expect(screen.getByText(/ID: abcdef123456/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(en.settings.blockedAt))).toBeInTheDocument();
    const unblock = screen.getByRole("button", { name: en.settings.unblock });

    // cancel
    fireEvent.click(unblock);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.common.cancel }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // success
    fireEvent.click(unblock);
    fns.unblockSender.mockResolvedValueOnce({ success: true });
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.settings.unblock }));
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(en.settings.senderUnblocked));
    expect(fns.unblockSender).toHaveBeenCalledWith("b1");

    // failure
    fireEvent.click(unblock);
    fns.unblockSender.mockResolvedValueOnce({ success: false });
    await act(async () => {
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: en.settings.unblock }));
    });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(en.common.error));

    // Arabic locale date branch
    const { unmount } = setup({ locale: "ar", dict: ar });
    fireEvent.click(screen.getByRole("tab", { name: new RegExp(ar.settings.blockedTab) }));
    expect(screen.getAllByRole("button", { name: ar.settings.unblock }).length).toBeGreaterThan(0);
    unmount();
  });
});
