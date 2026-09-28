"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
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
        if (fileInputRef.current) fileInputRef.current.value = "";
        toast.success(dict.settings.avatarUploaded);
      } else if (result?.error) {
        toast.error(
          dict.settings[result.error as keyof typeof dict.settings] ||
            dict.common.error,
        );
      }
    });
  }

  // Cancel selected avatar file before saving
  function handleCancelAvatarSelection() {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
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
  const isBioDirty = bio !== (user.bio || "");

  return (
    <div className="space-y-6">
      {/* Settings Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {dict.settings.title}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            إدارة ملفك الشخصي، المظهر، خيارات الخصوصية والتحكم في الرسائل
          </p>
        </div>
        {currentUsername && (
          <Link
            href={`/${currentUsername}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-border bg-card hover:bg-muted text-foreground transition-colors shrink-0 self-start sm:self-center"
          >
            <svg
              className="w-3.5 h-3.5 text-muted-foreground"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
            <span>معاينة صفحتك</span>
            <span className="text-muted-foreground font-mono" dir="ltr">
              @{currentUsername}
            </span>
          </Link>
        )}
      </div>

      {/* Tabs */}
      <nav
        aria-label="Settings tabs"
        className="flex items-center gap-1.5 p-1 bg-muted/60 dark:bg-muted/30 border border-border/70 rounded-lg overflow-x-auto no-scrollbar"
      >
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors shrink-0 cursor-pointer min-h-11 sm:min-h-0 ${
            activeTab === "profile"
              ? "bg-background text-foreground shadow-xs font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-background/50"
          }`}
        >
          <svg
            className="w-4 h-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span>{dict.settings.profileTab}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("username")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors shrink-0 cursor-pointer min-h-11 sm:min-h-0 ${
            activeTab === "username"
              ? "bg-background text-foreground shadow-xs font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-background/50"
          }`}
        >
          <svg
            className="w-4 h-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
          </svg>
          <span>{dict.settings.changeUsername}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("filters")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors shrink-0 cursor-pointer min-h-11 sm:min-h-0 ${
            activeTab === "filters"
              ? "bg-background text-foreground shadow-xs font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-background/50"
          }`}
        >
          <svg
            className="w-4 h-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span>{dict.settings.filtersTab}</span>
          <span className="ms-1 px-1.5 py-0.5 text-xs rounded bg-muted text-muted-foreground">
            {wordFilters.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("privacy")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors shrink-0 cursor-pointer min-h-11 sm:min-h-0 ${
            activeTab === "privacy"
              ? "bg-background text-foreground shadow-xs font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-background/50"
          }`}
        >
          <svg
            className="w-4 h-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span>{dict.settings.privacyTab}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("blocked")}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors shrink-0 cursor-pointer min-h-11 sm:min-h-0 ${
            activeTab === "blocked"
              ? "bg-background text-foreground shadow-xs font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-background/50"
          }`}
        >
          <svg
            className="w-4 h-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
          </svg>
          <span>{dict.settings.blockedTab}</span>
          <span className="ms-1 px-1.5 py-0.5 text-xs rounded bg-muted text-muted-foreground">
            {blockedSenders.length}
          </span>
        </button>
      </nav>

      {/* ── Tab 1: Profile (Avatar Upload + Bio + Theme + Custom Prompts + Account info) ── */}
      {activeTab === "profile" && (
        <div className="space-y-6">
          {/* Avatar Upload Card */}
          <div className="bg-card border border-border rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">
                {dict.settings.avatarUpload}
              </h3>
              {selectedFile && (
                <span className="text-xs text-primary-600 dark:text-primary-400 font-medium">
                  تم اختيار صورة جديدة
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Interactive Avatar button */}
              <div
                className="relative group cursor-pointer shrink-0"
                onClick={() => fileInputRef.current?.click()}
                title="انقر لتغيير الصورة"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
              >
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold text-3xl overflow-hidden border-2 border-primary-200 dark:border-primary-800 shadow-sm relative">
                  {displayAvatar ? (
                    <Image
                      src={displayAvatar}
                      alt={currentUsername || "avatar"}
                      width={112}
                      height={112}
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

                  {/* Hover Camera Overlay */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1">
                    <svg
                      className="w-5 h-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                      <circle cx="12" cy="13" r="3" />
                    </svg>
                    <span className="text-xs font-medium">تغيير</span>
                  </div>
                </div>

                {/* Small Camera Badge */}
                <div className="absolute bottom-0 inset-e-0 w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center shadow-xs border-2 border-background pointer-events-none">
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                    <circle cx="12" cy="13" r="3" />
                  </svg>
                </div>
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

                {selectedFile ? (
                  <div className="p-3 rounded-md bg-muted/60 border border-border space-y-2">
                    <div className="flex items-center justify-between gap-4 text-xs">
                      <span className="font-medium text-foreground truncate max-w-50">
                        {selectedFile.name}
                      </span>
                      <span className="text-muted-foreground shrink-0 font-mono">
                        {(selectedFile.size / 1024).toFixed(0)} KB
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleUploadAvatar}
                        disabled={isUploadingAvatar}
                        className="px-4 py-2 text-xs sm:text-sm font-medium rounded-md bg-primary-600 text-white hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        {isUploadingAvatar ? (
                          <>
                            <svg
                              className="w-3.5 h-3.5 animate-spin"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              />
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              />
                            </svg>
                            <span>{dict.common.loading}</span>
                          </>
                        ) : (
                          <span>{dict.settings.uploadAvatar}</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelAvatarSelection}
                        disabled={isUploadingAvatar}
                        className="px-3 py-2 text-xs sm:text-sm font-medium rounded-md border border-border bg-card hover:bg-muted text-muted-foreground transition-colors cursor-pointer"
                      >
                        {dict.common.cancel}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md border border-border bg-background hover:bg-muted text-foreground transition-colors cursor-pointer flex items-center gap-2"
                    >
                      <svg
                        className="w-4 h-4 text-muted-foreground"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                      <span>{dict.settings.uploadFromDevice}</span>
                    </button>

                    {user.hasGoogleAvatar && (
                      <button
                        type="button"
                        onClick={handleRestoreGoogleAvatar}
                        disabled={isRestoringGoogle}
                        className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md border border-border bg-background hover:bg-muted text-foreground transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
                        <span>
                          {isRestoringGoogle
                            ? "..."
                            : dict.settings.useGoogleAvatar}
                        </span>
                      </button>
                    )}

                    {currentAvatarUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        disabled={isRemovingAvatar}
                        className="px-3 py-2 text-xs sm:text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                      >
                        <svg
                          className="w-3.5 h-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18" />
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                        <span>
                          {isRemovingAvatar
                            ? "..."
                            : dict.settings.removeAvatar}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                <p className="text-xs text-muted-foreground">
                  JPG, PNG, WebP (بحد أقصى 5 ميجابايت)
                </p>
              </div>
            </div>
          </div>

          {/* Bio Card */}
          <form
            onSubmit={handleProfileSubmit}
            className="bg-card border border-border rounded-lg p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-bold text-foreground">
                  {dict.settings.bio}
                </label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  اكتب نبذة تظهر للزوار في صفحتك الشخصية للتعريف بنفسك
                </p>
              </div>
              {isBioDirty && (
                <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                  تعديلات غير محفوظة
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <textarea
                name="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={300}
                rows={3}
                placeholder={dict.settings.bioPlaceholder}
                className="w-full rounded-md border border-input bg-background px-4 py-2.5 text-sm resize-none focus:ring-2 focus:ring-ring focus:outline-none leading-relaxed"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>يمكنك استخدام الرموز والروابط</span>
                <span
                  className={
                    bio.length > 280 ? "text-amber-600 font-medium" : ""
                  }
                >
                  {bio.length}/300
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingProfile || !isBioDirty}
              className="rounded-md bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-2"
            >
              {isSavingProfile ? (
                <>
                  <svg
                    className="w-4 h-4 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>{dict.common.loading}</span>
                </>
              ) : (
                <span>{dict.settings.saveProfile}</span>
              )}
            </button>
          </form>

          {/* Profile Theme Customization */}
          <ThemePicker
            initialTheme={user.privacySettings?.theme || "default"}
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
            <div className="flex items-center gap-2">
              <svg
                className="w-4 h-4 text-muted-foreground shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <h3 className="text-base font-bold text-foreground">
                {dict.settings.accountInfo}
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-border">
              <div className="pt-2 sm:pt-0 sm:pe-4">
                <span className="text-xs text-muted-foreground block mb-1">
                  {dict.auth.username}
                </span>
                <span
                  className="font-mono font-medium text-foreground"
                  dir="ltr"
                >
                  @{currentUsername}
                </span>
              </div>
              <div className="pt-2 sm:pt-0 sm:px-4">
                <span className="text-xs text-muted-foreground block mb-1">
                  {dict.auth.email}
                </span>
                <span className="font-mono text-xs sm:text-sm font-medium text-foreground truncate block">
                  {user.email}
                </span>
              </div>
              <div className="pt-2 sm:pt-0 sm:ps-4">
                <span className="text-xs text-muted-foreground block mb-1">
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
            <p
              className="text-xs sm:text-sm text-muted-foreground mt-0.5 font-mono"
              dir="ltr"
            >
              @{currentUsername}
            </p>
          </div>

          {/* Alert: Can change or Cooldown active */}
          {canChangeUsername ? (
            <div className="rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 p-4 text-sm text-amber-900 dark:text-amber-200 flex items-start gap-3">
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
                <p className="text-xs text-amber-800 dark:text-amber-300/80 mt-1">
                  تغيير اسم المستخدم سيغير رابطك العام، وأي روابط قديمة قمت
                  بنشرها ستتوقف عن العمل.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-md bg-muted border border-border p-4 text-sm text-foreground flex items-start gap-3">
              <svg
                className="w-5 h-5 shrink-0 text-muted-foreground mt-0.5"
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
                <p className="text-xs text-muted-foreground mt-1">
                  تم تغيير اسم المستخدم مؤخراً لحماية الحساب من التغييرات
                  المتكررة.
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
                <span className="absolute inset-y-0 inset-s-3 z-10 flex items-center text-muted-foreground text-sm pointer-events-none font-mono">
                  @
                </span>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  disabled={!canChangeUsername || isChangingUsername}
                  placeholder="username_123"
                  dir="ltr"
                  className="w-full rounded-md border border-input bg-background ps-8 pe-4 py-2.5 text-sm font-mono focus:ring-2 focus:ring-ring focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>

              {/* Live Availability Feedback */}
              <div className="mt-2 text-xs">
                {usernameAvailability === "checking" && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <svg
                      className="w-3.5 h-3.5 animate-spin"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    <span>{dict.common.loading}</span>
                  </div>
                )}
                {usernameAvailability === "available" && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                      <svg
                        className="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>{dict.auth.usernameAvailable}</span>
                    </div>
                    <div className="p-2.5 rounded-md bg-muted/60 border border-border text-xs flex items-center gap-2">
                      <span className="text-muted-foreground">
                        رابط صفحتك الجديد:
                      </span>
                      <span
                        className="font-mono text-foreground font-semibold"
                        dir="ltr"
                      >
                        oul.me/{newUsername}
                      </span>
                    </div>
                  </div>
                )}
                {usernameAvailability === "taken" && (
                  <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400 font-medium">
                    <svg
                      className="w-4 h-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                    <span>{dict.auth.usernameTaken}</span>
                  </div>
                )}
                {usernameAvailability === "invalid" && (
                  <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400 font-medium">
                    <svg
                      className="w-4 h-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{dict.auth.usernameInvalid}</span>
                  </div>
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
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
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
              className="flex-1 rounded-md border border-input bg-background px-4 py-2.5 text-sm focus:ring-2 focus:ring-ring focus:outline-none"
            />
            <button
              type="submit"
              disabled={isAddingWord || !newWord.trim()}
              className="rounded-md bg-primary-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              {isAddingWord ? (
                <>
                  <svg
                    className="w-3.5 h-3.5 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>...</span>
                </>
              ) : (
                <>
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  <span>{dict.settings.addWord}</span>
                </>
              )}
            </button>
          </form>

          {/* Word list */}
          {wordFilters.length === 0 ? (
            <div className="py-8 text-center space-y-2 border border-border/60 rounded-lg bg-muted/20">
              <svg
                className="w-8 h-8 mx-auto text-muted-foreground/60"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
              <p className="text-sm font-medium text-foreground">
                {dict.settings.noWordFilters}
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                أضف الكلمات غير اللائقة أو العبارات التي ترغب في رفض الرسائل
                التي تحتوي عليها تلقائياً.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <span className="text-xs text-muted-foreground block">
                الكلمات المحظورة حالياً ({wordFilters.length}):
              </span>
              <div className="flex flex-wrap gap-2 pt-1">
                {wordFilters.map((f) => (
                  <span
                    key={f.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/70 hover:bg-muted border border-border text-xs sm:text-sm font-medium text-foreground transition-colors"
                  >
                    <span>{f.word}</span>
                    <button
                      type="button"
                      onClick={() => setFilterToDelete(f)}
                      className="text-muted-foreground hover:text-red-600 transition-colors p-0.5 cursor-pointer rounded hover:bg-background"
                      aria-label={`Delete ${f.word}`}
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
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
              <p className="text-xs text-muted-foreground mt-0.5">
                التحكم في وصول الرسائل وحالة صندوق الاستقبال
              </p>
            </div>

            <div className="p-4 rounded-lg border border-border bg-muted/30 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-foreground block">
                    {dict.settings.acceptMessages}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                      acceptMessages
                        ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {acceptMessages ? "مفعل" : "معطل"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {dict.settings.acceptMessagesDesc}
                </p>
              </div>

              {/* Accessible Switch Toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={acceptMessages}
                onClick={() => setAcceptMessages(!acceptMessages)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
                  acceptMessages ? "bg-primary-600" : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                    acceptMessages
                      ? "translate-x-5 rtl:-translate-x-5"
                      : "translate-x-0"
                  }`}
                />
              </button>
              {/* Hidden input for form submission */}
              <input
                type="checkbox"
                name="acceptMessages"
                checked={acceptMessages}
                onChange={() => {}}
                className="hidden"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingPrivacy}
              className="rounded-md bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-2"
            >
              {isSavingPrivacy ? (
                <>
                  <svg
                    className="w-4 h-4 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>{dict.common.loading}</span>
                </>
              ) : (
                <span>{dict.settings.savePrivacy}</span>
              )}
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
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {dict.settings.blockedSendersDesc}
            </p>
          </div>

          {blockedSenders.length === 0 ? (
            <div className="py-8 text-center space-y-2 border border-border/60 rounded-lg bg-muted/20">
              <svg
                className="w-8 h-8 mx-auto text-muted-foreground/60"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <p className="text-sm font-medium text-foreground">
                {dict.settings.noBlockedSenders}
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                عند حظر مرسل أي رسالة مسيئة من صندوق الوارد الخاص بك، سيظهر هنا
                وستتمكن من إدارة حظره في أي وقت.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border border border-border rounded-md overflow-hidden">
              {blockedSenders.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between p-3.5 bg-card hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground shrink-0">
                      <svg
                        className="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                      </svg>
                    </div>
                    <div>
                      <code
                        className="text-xs font-mono bg-muted px-2 py-0.5 rounded text-foreground font-semibold"
                        dir="ltr"
                      >
                        ID: {b.fingerprint.slice(0, 12)}...
                      </code>
                      <span className="text-xs text-muted-foreground block mt-0.5">
                        تم الحظر في:{" "}
                        {new Intl.DateTimeFormat(
                          locale === "ar" ? "ar-EG" : "en-US",
                          { dateStyle: "medium" },
                        ).format(new Date(b.createdAt))}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSenderToUnblock(b)}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-muted text-red-600 dark:text-red-400 hover:border-red-200 dark:hover:border-red-900/60 transition-colors cursor-pointer"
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
