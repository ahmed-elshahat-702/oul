"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import Image from "next/image";
import type { Dictionary } from "@/i18n/get-dictionary";
import {
  updateProfile,
  updateUsername,
  uploadAvatar,
  restoreGoogleAvatar,
  removeAvatar,
  updatePrivacySettings,
  addWordFilter,
  deleteWordFilter,
  unblockSender,
} from "@/actions/settings";
import { checkUsernameAvailable } from "@/actions/users";
import { toast } from "@/components/ui/toast";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import PushNotificationToggle from "@/components/push-notification-toggle";
import InstallPrompt from "@/components/install-prompt";
import ThemePicker from "@/components/theme-picker";
import CustomPromptManager from "@/components/custom-prompt-manager";

type UserData = {
  id: string;
  username: string | null;
  email: string;
  avatarUrl: string | null;
  bio: string | null;
  privacySettings: {
    acceptMessages?: boolean;
    emailNotifications?: boolean;
    pushNotifications?: boolean;
    lastUsernameChange?: string;
    googleAvatarUrl?: string;
    theme?: string;
    activePrompt?: string;
    pinnedMessageId?: string;
  } | null;
  createdAt: string;
  canChangeUsername: boolean;
  daysUntilUsernameChange: number;
  hasGoogleAvatar: boolean;
  googleAvatarUrl?: string | null;
};

type WordFilterData = {
  id: string;
  word: string;
  createdAt: string;
};

type BlockedData = {
  id: string;
  fingerprint: string;
  createdAt: string;
};

export default function SettingsClient({
  dict,
  user,
  wordFilters,
  blockedSenders,
  locale,
}: {
  dict: Dictionary;
  user: UserData;
  wordFilters: WordFilterData[];
  blockedSenders: BlockedData[];
  locale: string;
}) {
  const [activeTab, setActiveTab] = useState<
    "profile" | "username" | "filters" | "privacy" | "blocked"
  >("profile");

  const [profileTheme, setProfileTheme] = useState<string>(
    user.privacySettings?.theme || "default",
  );

  // Profile / Avatar state
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(
    user.avatarUrl || "",
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [bio, setBio] = useState(user.bio || "");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSavingProfile, startSavingProfile] = useTransition();
  const [isUploadingAvatar, startUploadingAvatar] = useTransition();
  const [isRestoringGoogle, startRestoringGoogle] = useTransition();
  const [isRemovingAvatar, startRemovingAvatar] = useTransition();

  // Username change state
  const [currentUsername, setCurrentUsername] = useState(user.username || "");
  const [newUsername, setNewUsername] = useState(user.username || "");
  const [canChangeUsername, setCanChangeUsername] = useState(
    user.canChangeUsername,
  );
  const [daysRemaining, setDaysRemaining] = useState(
    user.daysUntilUsernameChange,
  );
  const [showUsernameConfirm, setShowUsernameConfirm] = useState(false);
  const [isChangingUsername, startChangingUsername] = useTransition();
  const [usernameAvailability, setUsernameAvailability] = useState<
    "idle" | "checking" | "available" | "taken" | "invalid" | "same"
  >("idle");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced username availability check
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      if (!newUsername || newUsername.trim() === currentUsername) {
        setUsernameAvailability("same");
        return;
      }

      if (!/^[a-zA-Z0-9_]{3,20}$/.test(newUsername)) {
        setUsernameAvailability("invalid");
        return;
      }

      setUsernameAvailability("checking");
      const result = await checkUsernameAvailable(newUsername);
      setUsernameAvailability(result.available ? "available" : "taken");
    }, 400);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [newUsername, currentUsername]);

  // Privacy form state
  const [acceptMessages, setAcceptMessages] = useState(
    user.privacySettings?.acceptMessages ?? true,
  );
  const [isSavingPrivacy, startSavingPrivacy] = useTransition();

  // Word filter form state
  const [newWord, setNewWord] = useState("");
  const [isAddingWord, startAddingWord] = useTransition();
  const [filterToDelete, setFilterToDelete] = useState<WordFilterData | null>(
    null,
  );
  const [isDeletingWord, setIsDeletingWord] = useState(false);

  // Blocked senders state
  const [senderToUnblock, setSenderToUnblock] = useState<BlockedData | null>(
    null,
  );
  const [isUnblocking, setIsUnblocking] = useState(false);

  // Handle file selection for avatar upload
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error(dict.settings.fileTooLarge);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      toast.error(dict.settings.invalidFileType);
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  }

  // Handle avatar upload submit
  function handleUploadAvatar() {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append("avatar", selectedFile);

    startUploadingAvatar(async () => {
      const result = await uploadAvatar(null, formData);
      if (result?.success) {
        const uploadedUrl = (result.data?.avatarUrl as string) || previewUrl;
        setCurrentAvatarUrl(uploadedUrl || "");
        setSelectedFile(null);
        setPreviewUrl(null);
        toast.success(dict.settings.avatarUploaded);
      } else if (result?.error) {
        toast.error(
          dict.settings[result.error as keyof typeof dict.settings] ||
            dict.common.error,
        );
      }
    });
  }

  // Handle restore Google avatar
  function handleRestoreGoogleAvatar() {
    startRestoringGoogle(async () => {
      const result = await restoreGoogleAvatar();
      if (result?.success) {
        const restoredUrl =
          (result.data?.avatarUrl as string) || user.googleAvatarUrl;
        if (restoredUrl) {
          setCurrentAvatarUrl(restoredUrl);
        }
        setSelectedFile(null);
        setPreviewUrl(null);
        toast.success(dict.settings.googleAvatarRestored);
      } else if (result?.error) {
        toast.error(
          dict.settings[result.error as keyof typeof dict.settings] ||
            dict.common.error,
        );
      }
    });
  }

  // Handle remove avatar
  function handleRemoveAvatar() {
    startRemovingAvatar(async () => {
      const result = await removeAvatar();
      if (result?.success) {
        setCurrentAvatarUrl("");
        setSelectedFile(null);
        setPreviewUrl(null);
        toast.success(dict.settings.avatarRemoved);
      } else {
        toast.error(dict.common.error);
      }
    });
  }

  // Handle Bio Save
  async function handleProfileSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startSavingProfile(async () => {
      const result = await updateProfile(null, formData);
      if (result?.success) {
        toast.success(dict.settings.profileUpdated);
      } else if (result?.error) {
        toast.error(
          dict.settings[result.error as keyof typeof dict.settings] ||
            dict.common.error,
        );
      }
    });
  }

  // Handle Username Change Confirmation
  function handleConfirmUsernameChange() {
    const formData = new FormData();
    formData.append("username", newUsername);

    startChangingUsername(async () => {
      const result = await updateUsername(null, formData);
      setShowUsernameConfirm(false);

      if (result?.success) {
        setCurrentUsername(newUsername);
        setCanChangeUsername(false);
        setDaysRemaining(30);
        toast.success(dict.settings.usernameUpdated);
      } else if (result?.error) {
        toast.error(
          dict.settings[result.error as keyof typeof dict.settings] ||
            dict.auth[result.error as keyof typeof dict.auth] ||
            dict.common.error,
        );
      }
    });
  }

  // Handle Privacy Save
  async function handlePrivacySubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startSavingPrivacy(async () => {
      const result = await updatePrivacySettings(null, formData);
      if (result?.success) {
        toast.success(dict.settings.privacyUpdated);
      } else {
        toast.error(dict.common.error);
      }
    });
  }

  // Handle Add Word Filter
  async function handleAddWord(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newWord.trim()) return;

    const formData = new FormData();
    formData.append("word", newWord);

    startAddingWord(async () => {
      const result = await addWordFilter(null, formData);
      if (result?.success) {
        setNewWord("");
        toast.success(dict.settings.wordAdded);
      } else if (result?.error) {
        toast.error(
          dict.settings[result.error as keyof typeof dict.settings] ||
            dict.common.error,
        );
      }
    });
  }

  // Handle Delete Word Filter
  async function handleConfirmDeleteFilter() {
    if (!filterToDelete) return;
    setIsDeletingWord(true);
    const result = await deleteWordFilter(filterToDelete.id);
    setIsDeletingWord(false);
    setFilterToDelete(null);

    if (result?.success) {
      toast.success(dict.settings.wordDeleted);
    } else {
      toast.error(dict.common.error);
    }
  }

  // Handle Unblock Sender
  async function handleConfirmUnblock() {
    if (!senderToUnblock) return;
    setIsUnblocking(true);
    const result = await unblockSender(senderToUnblock.id);
    setIsUnblocking(false);
    setSenderToUnblock(null);

    if (result?.success) {
      toast.success(dict.settings.senderUnblocked);
    } else {
      toast.error(dict.common.error);
    }
  }

  const formattedJoinDate = new Intl.DateTimeFormat(
    locale === "ar" ? "ar-EG" : "en-US",
    { dateStyle: "long" },
  ).format(new Date(user.createdAt));

  const displayAvatar = previewUrl || currentAvatarUrl;

  return (
    <div
      data-theme={profileTheme !== "default" ? profileTheme : undefined}
      className="space-y-6 transition-colors rounded-xl"
    >
      <h1 className="text-2xl font-bold">{dict.settings.title}</h1>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab("profile")}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors shrink-0 ${
            activeTab === "profile"
              ? "bg-primary-600 text-white"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          {dict.settings.profileTab}
        </button>
        <button
          onClick={() => setActiveTab("username")}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors shrink-0 ${
            activeTab === "username"
              ? "bg-primary-600 text-white"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          {dict.settings.changeUsername}
        </button>
        <button
          onClick={() => setActiveTab("filters")}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors shrink-0 ${
            activeTab === "filters"
              ? "bg-primary-600 text-white"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          {dict.settings.filtersTab} ({wordFilters.length})
        </button>
        <button
          onClick={() => setActiveTab("privacy")}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors shrink-0 ${
            activeTab === "privacy"
              ? "bg-primary-600 text-white"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          {dict.settings.privacyTab}
        </button>
        <button
          onClick={() => setActiveTab("blocked")}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors shrink-0 ${
            activeTab === "blocked"
              ? "bg-primary-600 text-white"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          {dict.settings.blockedTab} ({blockedSenders.length})
        </button>
      </div>

      {/* ── Tab 1: Profile (Avatar Upload + Bio) ── */}
      {activeTab === "profile" && (
        <div className="space-y-6">
          {/* Avatar Upload Card */}
          <div className="bg-card border border-border rounded-lg p-5 space-y-4">
            <h3 className="text-base font-bold text-foreground">
              {dict.settings.avatarUpload}
            </h3>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Avatar Preview */}
              <div className="relative w-24 h-24 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold text-3xl overflow-hidden border-2 border-primary-200 dark:border-primary-800 shadow-sm shrink-0">
                {displayAvatar ? (
                  <Image
                    src={displayAvatar}
                    alt={currentUsername || "avatar"}
                    width={96}
                    height={96}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    unoptimized={
                      displayAvatar.startsWith("blob:") ||
                      displayAvatar.startsWith("data:")
                    }
                  />
                ) : (
                  currentUsername?.[0]?.toUpperCase() || "?"
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 w-full sm:w-auto">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 text-sm font-medium rounded-md border border-border bg-background hover:bg-muted transition-colors cursor-pointer"
                  >
                    {dict.settings.uploadFromDevice}
                  </button>

                  {/* Save button if file chosen */}
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={handleUploadAvatar}
                      disabled={isUploadingAvatar}
                      className="px-4 py-2 text-sm font-medium rounded-md bg-primary-600 text-white hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {isUploadingAvatar
                        ? dict.common.loading
                        : dict.settings.uploadAvatar}
                    </button>
                  )}

                  {/* Restore Google Avatar button */}
                  {user.hasGoogleAvatar && (
                    <button
                      type="button"
                      onClick={handleRestoreGoogleAvatar}
                      disabled={isRestoringGoogle}
                      className="px-4 py-2 text-sm font-medium rounded-md border border-border bg-background hover:bg-muted transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                          fill="#4285F4"
                        />
                        <path
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          fill="#EA4335"
                        />
                      </svg>
                      {isRestoringGoogle
                        ? "..."
                        : dict.settings.useGoogleAvatar}
                    </button>
                  )}

                  {/* Remove Avatar button */}
                  {currentAvatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      disabled={isRemovingAvatar}
                      className="px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {isRemovingAvatar ? "..." : dict.settings.removeAvatar}
                    </button>
                  )}
                </div>

                <p className="text-xs text-muted-foreground">
                  JPG, PNG, WebP (Max 5MB)
                </p>
              </div>
            </div>
          </div>

          {/* Bio Card */}
          <form
            onSubmit={handleProfileSubmit}
            className="bg-card border border-border rounded-lg p-5 space-y-4"
          >
            <div>
              <label className="block text-sm font-medium mb-1">
                {dict.settings.bio}
              </label>
              <textarea
                name="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={300}
                rows={3}
                placeholder={dict.settings.bioPlaceholder}
                className="w-full rounded-md border border-input bg-background px-4 py-2.5 text-sm resize-none focus:ring-2 focus:ring-ring"
              />
              <span className="text-xs text-muted-foreground block text-end">
                {bio.length}/300
              </span>
            </div>

            <button
              type="submit"
              disabled={isSavingProfile}
              className="rounded-md bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSavingProfile
                ? dict.common.loading
                : dict.settings.saveProfile}
            </button>
          </form>

          {/* Profile Theme Customization */}
          <ThemePicker
            initialTheme={profileTheme}
            onThemeChange={setProfileTheme}
            dict={dict}
          />

          {/* Custom Prompts Manager */}
          <CustomPromptManager
            initialPrompt={user.privacySettings?.activePrompt}
            username={currentUsername}
            dict={dict}
          />

          {/* Account info card */}
          <div className="bg-card border border-border rounded-lg p-5 space-y-4">
            <h3 className="text-base font-bold text-foreground">
              {dict.settings.accountInfo}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground block">
                  {dict.auth.username}
                </span>
                <span className="font-medium text-foreground">
                  @{currentUsername}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">
                  {dict.auth.email}
                </span>
                <span className="font-medium text-foreground">
                  {user.email}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">
                  {dict.settings.joinedAt}
                </span>
                <span className="font-medium text-foreground">
                  {formattedJoinDate}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab 2: Change Username (30 days restriction) ── */}
      {activeTab === "username" && (
        <div className="bg-card border border-border rounded-lg p-5 space-y-5">
          <div>
            <h3 className="text-lg font-bold">
              {dict.settings.changeUsername}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              @{currentUsername}
            </p>
          </div>

          {/* Alert: Can change or Cooldown active */}
          {canChangeUsername ? (
            <div className="rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 text-sm text-amber-900 dark:text-amber-200 flex items-start gap-3">
              <svg
                className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <div>
                <p className="font-semibold">{dict.settings.usernameNotice}</p>
              </div>
            </div>
          ) : (
            <div className="rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-4 text-sm text-red-900 dark:text-red-200 flex items-start gap-3">
              <svg
                className="w-5 h-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <div>
                <p className="font-semibold">
                  {dict.settings.usernameCooldown.replace(
                    "{days}",
                    String(daysRemaining),
                  )}
                </p>
              </div>
            </div>
          )}

          {/* Form */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">
                {dict.auth.chooseUsername}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 inset-s-3 z-10 flex items-center text-muted-foreground text-sm pointer-events-none">
                  @
                </span>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  disabled={!canChangeUsername || isChangingUsername}
                  placeholder="username_123"
                  dir="ltr"
                  className="w-full rounded-md border border-input bg-background ps-8 pe-4 py-2.5 text-sm focus:ring-2 focus:ring-ring disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>

              {/* Feedback */}
              <div className="mt-1.5 text-xs">
                {usernameAvailability === "checking" && (
                  <span className="text-muted-foreground">
                    {dict.common.loading}
                  </span>
                )}
                {usernameAvailability === "available" && (
                  <span className="text-green-600 dark:text-green-400">
                    {dict.auth.usernameAvailable}
                  </span>
                )}
                {usernameAvailability === "taken" && (
                  <span className="text-red-600 dark:text-red-400">
                    {dict.auth.usernameTaken}
                  </span>
                )}
                {usernameAvailability === "invalid" && (
                  <span className="text-red-600 dark:text-red-400">
                    {dict.auth.usernameInvalid}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowUsernameConfirm(true)}
              disabled={
                !canChangeUsername ||
                isChangingUsername ||
                usernameAvailability !== "available"
              }
              className="rounded-md bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {dict.settings.changeUsername}
            </button>
          </div>

          {/* Username Change Confirmation Dialog */}
          <ConfirmDialog
            isOpen={showUsernameConfirm}
            title={dict.settings.confirmUsernameChange}
            description={dict.settings.confirmUsernameDesc.replace(
              "{username}",
              newUsername,
            )}
            confirmLabel={dict.settings.changeUsername}
            cancelLabel={dict.common.cancel}
            isDestructive={false}
            isLoading={isChangingUsername}
            onConfirm={handleConfirmUsernameChange}
            onCancel={() => setShowUsernameConfirm(false)}
          />
        </div>
      )}

      {/* ── Tab 3: Word Filters ── */}
      {activeTab === "filters" && (
        <div className="bg-card border border-border rounded-lg p-5 space-y-5">
          <div>
            <h3 className="text-lg font-bold">{dict.settings.wordFilters}</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {dict.settings.wordFiltersDesc}
            </p>
          </div>

          {/* Add word form */}
          <form onSubmit={handleAddWord} className="flex gap-2">
            <input
              type="text"
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder={dict.settings.addWordPlaceholder}
              className="flex-1 rounded-md border border-input bg-background px-4 py-2 text-sm focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={isAddingWord || !newWord.trim()}
              className="rounded-md bg-primary-600 px-5 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isAddingWord ? "..." : dict.settings.addWord}
            </button>
          </form>

          {/* Word list */}
          {wordFilters.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              {dict.settings.noWordFilters}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 pt-2">
              {wordFilters.map((f) => (
                <span
                  key={f.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted border border-border text-xs sm:text-sm font-medium"
                >
                  <span>{f.word}</span>
                  <button
                    type="button"
                    onClick={() => setFilterToDelete(f)}
                    className="text-muted-foreground hover:text-red-500 transition-colors text-xs p-0.5 cursor-pointer"
                    aria-label={`Delete ${f.word}`}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Tab 4: Privacy & Notifications ── */}
      {activeTab === "privacy" && (
        <div className="space-y-6">
          <form
            onSubmit={handlePrivacySubmit}
            className="bg-card border border-border rounded-lg p-5 space-y-5"
          >
            <div>
              <h3 className="text-lg font-bold">
                {dict.settings.privacyOptions}
              </h3>
            </div>

            <div className="space-y-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="acceptMessages"
                  checked={acceptMessages}
                  onChange={(e) => setAcceptMessages(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-input text-primary-600 focus:ring-primary-500"
                />
                <div>
                  <span className="text-sm font-medium block">
                    {dict.settings.acceptMessages}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {dict.settings.acceptMessagesDesc}
                  </span>
                </div>
              </label>

              {/* [Email notifications paused temporarily - re-enable when ready]
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="emailNotifications"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-input text-primary-600 focus:ring-primary-500"
                />
                <div>
                  <span className="text-sm font-medium block">
                    {dict.settings.emailNotifications}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {dict.settings.emailNotificationsDesc}
                  </span>
                </div>
              </label>
              */}
            </div>

            <button
              type="submit"
              disabled={isSavingPrivacy}
              className="rounded-md bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSavingPrivacy
                ? dict.common.loading
                : dict.settings.savePrivacy}
            </button>
          </form>

          {/* Web Push Notifications Component */}
          <PushNotificationToggle dict={dict} />

          {/* PWA Install Banner */}
          <InstallPrompt dict={dict} />
        </div>
      )}

      {/* ── Tab 5: Blocked senders ── */}
      {activeTab === "blocked" && (
        <div className="bg-card border border-border rounded-lg p-5 space-y-5">
          <div>
            <h3 className="text-lg font-bold">
              {dict.settings.blockedSenders}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {dict.settings.blockedSendersDesc}
            </p>
          </div>

          {blockedSenders.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              {dict.settings.noBlockedSenders}
            </p>
          ) : (
            <div className="divide-y divide-border">
              {blockedSenders.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between py-3"
                >
                  <div>
                    <code className="text-xs bg-muted px-2 py-1 rounded">
                      {b.fingerprint.slice(0, 12)}...
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSenderToUnblock(b)}
                    className="text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400 cursor-pointer"
                  >
                    {dict.settings.unblock}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete Word Filter Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!filterToDelete}
        title={dict.common.delete}
        description={`"${filterToDelete?.word}"?`}
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        isDestructive={true}
        isLoading={isDeletingWord}
        onConfirm={handleConfirmDeleteFilter}
        onCancel={() => setFilterToDelete(null)}
      />

      {/* Unblock Sender Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!senderToUnblock}
        title={dict.settings.unblock}
        description={dict.settings.unblock}
        confirmLabel={dict.settings.unblock}
        cancelLabel={dict.common.cancel}
        isDestructive={false}
        isLoading={isUnblocking}
        onConfirm={handleConfirmUnblock}
        onCancel={() => setSenderToUnblock(null)}
      />
    </div>
  );
}
