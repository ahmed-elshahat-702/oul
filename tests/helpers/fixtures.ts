import type { AppSession } from "@/auth";

let counter = 0;
export function nextId(prefix = "id") {
  counter += 1;
  return `${prefix}-${counter}`;
}

export function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: nextId("user"),
    username: "tester",
    email: "tester@example.com",
    passwordHash: null,
    avatarUrl: null,
    bio: null,
    privacySettings: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

export function makeMessage(overrides: Record<string, unknown> = {}) {
  return {
    id: nextId("msg"),
    recipientId: "user-1",
    senderId: null,
    content: "hello",
    senderFingerprint: "fingerprint-1",
    status: "approved",
    senderDeleted: false,
    recipientDeleted: false,
    toxicityScore: null,
    replyContent: null,
    isReplyPublic: false,
    replyMediaUrl: null,
    replyMediaType: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

export function makeReport(overrides: Record<string, unknown> = {}) {
  return {
    id: nextId("report"),
    messageId: "msg-1",
    reason: "abuse",
    status: "pending",
    reviewedAt: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

export function makeSession(overrides: Record<string, unknown> = {}): AppSession {
  return {
    user: {
      id: "user-1",
      email: "user@example.com",
      username: "tester",
      name: "Tester",
      image: null,
      avatarUrl: null,
      ...overrides,
    },
    session: {},
  } as AppSession;
}

export function makeFormData(entries: Record<string, FormDataEntryValue | null>): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    if (value === null || value === undefined) continue;
    fd.set(key, value);
  }
  return fd;
}

export const FILE_BYTES = {
  png: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]),
  jpeg: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]),
  gif: new TextEncoder().encode("GIF89a"),
  webp: new Uint8Array([...new TextEncoder().encode("RIFF"), 0, 0, 0, 0, ...new TextEncoder().encode("WEBP")]),
  mp3Id3: new Uint8Array([0x49, 0x44, 0x33, 0, 0]),
  mp3Frame: new Uint8Array([0xff, 0xfb, 0x00, 0x00]),
  mp4: new Uint8Array([0, 0, 0, 0, ...new TextEncoder().encode("ftyp"), 0, 0, 0, 0]),
  webm: new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0]),
};

export function makeFile(bytes: Uint8Array, type = "image/png", name = "file.bin"): File {
  return new File([bytes as BlobPart], name, { type });
}
