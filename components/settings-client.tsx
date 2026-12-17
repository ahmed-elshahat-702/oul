"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import type { ReactNode } from "react";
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
import {
  Badge,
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
  Label,
  EmptyState,
  PageHeader,
} from "@/components/ui";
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

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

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

  // Resolve a localized, guaranteed-string error message from the dictionary.
  function translateError(key: string): string {
    const settingsValue = (dict.settings as Record<string, unknown>)[key];
    if (typeof settingsValue === "string") return settingsValue;
    const authValue = (dict.auth as Record<string, unknown>)[key];
    if (typeof authValue === "string") return authValue;
    return dict.common.error;
  }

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
    setPreviewUrl(URL.createObjectURL(file));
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
          translateError(result.error),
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
          translateError(result.error),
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
          translateError(result.error),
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
        toast.error(translateError(result.error));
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
          translateError(result.error),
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

  const tabs: Array<{
    id: "profile" | "username" | "filters" | "privacy" | "blocked";
    label: string;
    icon: ReactNode;
    count?: number;
  }> = [
    {
      id: "profile",
      label: dict.settings.profileTab,
      icon: (
        <svg
          className="h-4 w-4 shrink-0"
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
      ),
    },
    {
      id: "username",
      label: dict.settings.changeUsername,
      icon: (
        <svg
          className="h-4 w-4 shrink-0"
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
      ),
    },
    {
      id: "filters",
      label: dict.settings.filtersTab,
      count: wordFilters.length,
      icon: (
        <svg
          className="h-4 w-4 shrink-0"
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
      ),
    },
    {
      id: "privacy",
      label: dict.settings.privacyTab,
      icon: (
        <svg
          className="h-4 w-4 shrink-0"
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
      ),
    },
    {
      id: "blocked",
      label: dict.settings.blockedTab,
      count: blockedSenders.length,
      icon: (
        <svg
          className="h-4 w-4 shrink-0"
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
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Settings Page Header */}
      <PageHeader
        eyebrow={dict.settings.headerEyebrow}
        title={dict.settings.title}
        description={dict.settings.headerDescription}
        icon={
          <svg
            className="h-3 w-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        }
        action={
          currentUsername ? (
            <Link
              href={`/${currentUsername}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-border/70 bg-card/60 px-4 py-2 text-[13px] font-semibold text-foreground transition-all duration-200 ease-apple hover:bg-muted active:scale-[0.97]"
            >
              <svg
                className="h-4 w-4 text-muted-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              <span>
                {dict.settings.previewProfile}
              </span>
              <span
                className="font-mono text-[11px] text-muted-foreground"
                dir="ltr"
              >
                @{currentUsername}
              </span>
            </Link>
          ) : undefined
        }
      />

      {/* Tabs rail */}
      <nav
        aria-label={dict.settings.tabsAriaLabel}
        role="tablist"
        className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border/60 bg-card/40 p-1 scrollbar-none"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`group relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium outline-none transition-all duration-300 ease-apple focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0 sm:text-[13px] ${
                isActive
                  ? "bg-elevated font-semibold text-foreground shadow-oul-sm"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              }`}
            >
              <span
                className={
                  isActive
                    ? "text-primary-300"
                    : "text-muted-foreground group-hover:text-foreground"
                }
              >
                {tab.icon}
              </span>
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <Badge
                  variant={isActive ? "primary" : "neutral"}
                  className="ms-0.5"
                >
                  {tab.count}
                </Badge>
              )}
              {isActive && (
                <span
                  className="absolute inset-x-3 -bottom-0.75 h-0.5 rounded-full bg-linear-to-r from-primary-400 to-accent-300"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>

      <div role="tabpanel" key={activeTab} className="anim-fade space-y-6">
        {/* ── Tab 1: Profile (Avatar Upload + Bio + Theme + Custom Prompts + Account info) ── */}
        {activeTab === "profile" && (
          <>
            {/* Avatar Upload Card */}
            <Card>
              <CardHairline />
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <CardEyebrow>{dict.settings.profileIdentity}</CardEyebrow>
                    <CardTitle className="mt-1">
                      {dict.settings.avatarUpload}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {dict.settings.avatarDescription}
                    </CardDescription>
                  </div>
                  {selectedFile && (
                    <Badge variant="info">{dict.settings.newImage}</Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent>
                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  {/* Interactive Avatar button */}
                  <div
                    className="group relative shrink-0 cursor-pointer rounded-full"
                    onClick={() => fileInputRef.current?.click()}
                    title={dict.settings.changeAvatar}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                  >
                    <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-border bg-elevated text-3xl font-semibold text-primary-300 shadow-oul-sm ring-1 ring-primary-500/20 sm:h-28 sm:w-28">
                      {displayAvatar ? (
                        <Image
                          src={displayAvatar}
                          alt={currentUsername || "avatar"}
                          width={112}
                          height={112}
                          className="h-full w-full object-cover"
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
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-background/80 text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <svg
                          className="h-5 w-5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                          <circle cx="12" cy="13" r="3" />
                        </svg>
                        <span className="text-xs font-medium">
                          {dict.settings.changeAvatar}
                        </span>
                      </div>
                    </div>

                    {/* Small Camera Badge */}
                    <div className="pointer-events-none absolute bottom-0 inset-e-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-primary-600 text-white shadow-oul-sm">
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                        <circle cx="12" cy="13" r="3" />
                      </svg>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="w-full space-y-3 sm:w-auto">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                    />

                    {selectedFile ? (
                      <div className="space-y-3 rounded-xl border border-border bg-elevated/60 p-4">
                        <div className="flex items-center justify-between gap-4 text-xs">
                          <span className="max-w-50 truncate font-medium text-foreground">
                            {selectedFile.name}
                          </span>
                          <span className="shrink-0 font-mono text-muted-foreground">
                            {(selectedFile.size / 1024).toFixed(0)} KB
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleUploadAvatar}
                            disabled={isUploadingAvatar}
                          >
                            {isUploadingAvatar ? (
                              <>
                                <svg
                                  className="h-3.5 w-3.5 animate-spin"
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
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handleCancelAvatarSelection}
                            disabled={isUploadingAvatar}
                          >
                            {dict.common.cancel}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <svg
                            className="h-4 w-4 text-muted-foreground"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="17 8 12 3 7 8" />
                            <line x1="12" y1="3" x2="12" y2="15" />
                          </svg>
                          <span>{dict.settings.uploadFromDevice}</span>
                        </Button>

                        {user.hasGoogleAvatar && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handleRestoreGoogleAvatar}
                            disabled={isRestoringGoogle}
                          >
                            <svg
                              className="h-4 w-4 shrink-0"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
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
                          </Button>
                        )}

                        {currentAvatarUrl && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={handleRemoveAvatar}
                            disabled={isRemovingAvatar}
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <svg
                              className="h-3.5 w-3.5"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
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
                          </Button>
                        )}
                      </div>
                    )}

                    <p className="text-xs text-muted-foreground">
                      {dict.settings.avatarFileTypes}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Bio Card */}
            <form onSubmit={handleProfileSubmit}>
              <Card>
                <CardHairline />
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardEyebrow>{dict.settings.bioEyebrow}</CardEyebrow>
                      <CardTitle className="mt-1">
                        {dict.settings.bio}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {dict.settings.bioDescription}
                      </CardDescription>
                    </div>
                    {isBioDirty && (
                      <Badge variant="warning">
                        {dict.settings.unsavedChanges}
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-2">
                  <Label htmlFor="settings-bio" className="sr-only">
                    {dict.settings.bio}
                  </Label>
                  <Textarea
                    id="settings-bio"
                    name="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={300}
                    rows={3}
                    placeholder={dict.settings.bioPlaceholder}
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{dict.settings.bioHelper}</span>
                    <span
                      className={
                        bio.length > 280 ? "font-medium text-warning" : ""
                      }
                    >
                      {bio.length}/300
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="justify-end">
                  <Button
                    type="submit"
                    disabled={isSavingProfile || !isBioDirty}
                  >
                    {isSavingProfile ? (
                      <>
                        <svg
                          className="h-4 w-4 animate-spin"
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
                  </Button>
                </CardFooter>
              </Card>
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
            <Card>
              <CardHairline />
              <CardHeader>
                <div className="flex items-center gap-2">
                  <svg
                    className="h-4 w-4 shrink-0 text-primary-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                  <CardTitle>{dict.settings.accountInfo}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-border bg-elevated/40 p-4">
                    <span className="mb-1 block text-xs text-muted-foreground">
                      {dict.auth.username}
                    </span>
                    <span
                      className="font-mono font-medium text-foreground"
                      dir="ltr"
                    >
                      @{currentUsername}
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-elevated/40 p-4">
                    <span className="mb-1 block text-xs text-muted-foreground">
                      {dict.auth.email}
                    </span>
                    <span
                      className="block truncate font-mono text-xs font-medium text-foreground sm:text-sm"
                      dir="ltr"
                    >
                      {user.email}
                    </span>
                  </div>
                  <div className="rounded-xl border border-border bg-elevated/40 p-4">
                    <span className="mb-1 block text-xs text-muted-foreground">
                      {dict.settings.joinedAt}
                    </span>
                    <span className="font-medium text-foreground">
                      {formattedJoinDate}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* ── Tab 2: Change Username (30 days restriction) ── */}
        {activeTab === "username" && (
          <Card>
            <CardHairline />
            <CardHeader>
              <CardEyebrow>{dict.settings.publicIdentity}</CardEyebrow>
              <CardTitle className="mt-1">
                {dict.settings.changeUsername}
              </CardTitle>
              <CardDescription className="mt-1 font-mono" dir="ltr">
                @{currentUsername}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* Alert: Can change or Cooldown active */}
              {canChangeUsername ? (
                <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4">
                  <svg
                    className="mt-0.5 h-5 w-5 shrink-0 text-warning"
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
                    <p className="text-sm font-semibold text-warning">
                      {dict.settings.usernameNotice}
                    </p>
                    <p className="mt-1 text-xs text-foreground/70">
                      {dict.settings.usernameNoticeDescription}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/50 p-4">
                  <svg
                    className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground"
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
                    <p className="text-sm font-semibold text-foreground">
                      {dict.settings.usernameCooldown.replace(
                        "{days}",
                        String(daysRemaining),
                      )}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {dict.settings.usernameCooldownDescription}
                    </p>
                  </div>
                </div>
              )}

              {/* Form */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="settings-new-username">
                    {dict.auth.chooseUsername}
                  </Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 inset-s-3 z-10 flex items-center font-mono text-sm text-muted-foreground">
                      @
                    </span>
                    <Input
                      id="settings-new-username"
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      disabled={!canChangeUsername || isChangingUsername}
                      placeholder="username_123"
                      dir="ltr"
                      className="ps-8 font-mono"
                    />
                  </div>

                  {/* Live Availability Feedback */}
                  <div className="mt-2 text-xs">
                    {usernameAvailability === "checking" && (
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <svg
                          className="h-3.5 w-3.5 animate-spin"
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
                        <div className="flex items-center gap-1.5 font-medium text-success">
                          <svg
                            className="h-4 w-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <span>{dict.auth.usernameAvailable}</span>
                        </div>
                        <div className="flex items-center gap-2 rounded-xl border border-success/20 bg-success/5 p-2.5 text-xs">
                          <span className="text-muted-foreground">
                            {dict.settings.newProfileLink}
                          </span>
                          <span
                            className="font-mono font-semibold text-foreground"
                            dir="ltr"
                          >
                            oul.me/{newUsername}
                          </span>
                        </div>
                      </div>
                    )}
                    {usernameAvailability === "taken" && (
                      <div className="flex items-center gap-1.5 font-medium text-destructive">
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <circle cx="12" cy="12" r="10" />
                          <line x1="15" y1="9" x2="9" y2="15" />
                          <line x1="9" y1="9" x2="15" y2="15" />
                        </svg>
                        <span>{dict.auth.usernameTaken}</span>
                      </div>
                    )}
                    {usernameAvailability === "invalid" && (
                      <div className="flex items-center gap-1.5 font-medium text-destructive">
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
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

                <Button
                  type="button"
                  onClick={() => setShowUsernameConfirm(true)}
                  disabled={
                    !canChangeUsername ||
                    isChangingUsername ||
                    usernameAvailability !== "available"
                  }
                >
                  {dict.settings.changeUsername}
                </Button>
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
            </CardContent>
          </Card>
        )}

        {/* ── Tab 3: Word Filters ── */}
        {activeTab === "filters" && (
          <Card>
            <CardHairline />
            <CardHeader>
              <CardEyebrow>{dict.settings.protection}</CardEyebrow>
              <CardTitle className="mt-1">
                {dict.settings.wordFilters}
              </CardTitle>
              <CardDescription className="mt-1">
                {dict.settings.wordFiltersDesc}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* Add word form */}
              <form onSubmit={handleAddWord} className="flex gap-2">
                <Input
                  type="text"
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  placeholder={dict.settings.addWordPlaceholder}
                  className="flex-1"
                />
                <Button
                  type="submit"
                  disabled={isAddingWord || !newWord.trim()}
                  className="shrink-0"
                >
                  {isAddingWord ? (
                    <>
                      <svg
                        className="h-3.5 w-3.5 animate-spin"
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
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                      <span>{dict.settings.addWord}</span>
                    </>
                  )}
                </Button>
              </form>

              {/* Word list */}
              {wordFilters.length === 0 ? (
                <EmptyState
                  icon={
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                    </svg>
                  }
                  title={dict.settings.noWordFilters}
                  description={dict.settings.noWordFiltersDescription}
                />
              ) : (
                <div className="space-y-3">
                  <span className="block text-xs text-muted-foreground">
                    {dict.settings.currentBlockedWords.replace(
                      "{count}",
                      String(wordFilters.length),
                    )}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {wordFilters.map((f) => (
                      <span
                        key={f.id}
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-elevated/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-destructive/30 sm:text-sm"
                      >
                        <span>{f.word}</span>
                        <button
                          type="button"
                          onClick={() => setFilterToDelete(f)}
                          className="cursor-pointer rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          aria-label={dict.settings.deleteWord.replace(
                            "{word}",
                            f.word,
                          )}
                        >
                          <svg
                            className="h-3 w-3"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── Tab 4: Privacy & Notifications ── */}
        {activeTab === "privacy" && (
          <>
            <form onSubmit={handlePrivacySubmit}>
              <Card>
                <CardHairline />
                <CardHeader>
                  <CardEyebrow>{dict.settings.controls}</CardEyebrow>
                  <CardTitle className="mt-1">
                    {dict.settings.privacyOptions}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {dict.settings.privacyDescription}
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-elevated/40 p-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="block text-sm font-semibold text-foreground">
                          {dict.settings.acceptMessages}
                        </span>
                        <Badge variant={acceptMessages ? "success" : "neutral"}>
                          {acceptMessages
                            ? dict.settings.enabled
                            : dict.settings.disabled}
                        </Badge>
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
                      aria-label={dict.settings.acceptMessages}
                      onClick={() => setAcceptMessages(!acceptMessages)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-apple focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                        acceptMessages
                          ? "bg-primary-600"
                          : "bg-muted-foreground/30"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-oul-sm transition duration-200 ease-apple ${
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
                </CardContent>

                <CardFooter className="justify-end">
                  <Button type="submit" disabled={isSavingPrivacy}>
                    {isSavingPrivacy ? (
                      <>
                        <svg
                          className="h-4 w-4 animate-spin"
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
                  </Button>
                </CardFooter>
              </Card>
            </form>

            {/* Web Push Notifications Component */}
            <PushNotificationToggle dict={dict} />

            {/* PWA Install Banner */}
            <InstallPrompt dict={dict} />
          </>
        )}

        {/* ── Tab 5: Blocked senders ── */}
        {activeTab === "blocked" && (
          <Card>
            <CardHairline />
            <CardHeader>
              <CardEyebrow>{dict.settings.protection}</CardEyebrow>
              <CardTitle className="mt-1">
                {dict.settings.blockedSenders}
              </CardTitle>
              <CardDescription className="mt-1">
                {dict.settings.blockedSendersDesc}
              </CardDescription>
            </CardHeader>

            <CardContent>
              {blockedSenders.length === 0 ? (
                <EmptyState
                  icon={
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  }
                  title={dict.settings.noBlockedSenders}
                  description={dict.settings.noBlockedSendersDescription}
                />
              ) : (
                <div className="space-y-2">
                  {blockedSenders.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-elevated/40 p-3.5 transition-colors hover:border-destructive/20"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground">
                          <svg
                            className="h-4 w-4"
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
                        </div>
                        <div>
                          <code
                            className="block rounded-lg bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground"
                            dir="ltr"
                          >
                            ID: {b.fingerprint.slice(0, 12)}...
                          </code>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {dict.settings.blockedAt}{" "}
                            {new Intl.DateTimeFormat(
                              locale === "ar" ? "ar-EG" : "en-US",
                              { dateStyle: "medium" },
                            ).format(new Date(b.createdAt))}
                          </span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSenderToUnblock(b)}
                        className="text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                      >
                        {dict.settings.unblock}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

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
