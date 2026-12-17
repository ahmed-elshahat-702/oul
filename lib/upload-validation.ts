const FILE_SIGNATURES: Record<string, (bytes: Uint8Array) => boolean> = {
  "audio/mpeg": (bytes) =>
    bytes.length >= 3 &&
    ((bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
      (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)),
  "audio/mp4": (bytes) =>
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.subarray(4, 8)) === "ftyp",
  "audio/webm": (bytes) =>
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3,
  "video/mp4": (bytes) =>
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.subarray(4, 8)) === "ftyp",
  "video/webm": (bytes) =>
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3,
  "image/jpeg": (bytes) =>
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff,
  "image/png": (bytes) =>
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a,
  "image/webp": (bytes) =>
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP",
  "image/gif": (bytes) =>
    bytes.length >= 6 &&
    (String.fromCharCode(...bytes.subarray(0, 6)) === "GIF87a" ||
      String.fromCharCode(...bytes.subarray(0, 6)) === "GIF89a"),
};

const FILE_EXTENSIONS: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/webm": "webm",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export type UploadFileError =
  | "noFileUploaded"
  | "fileTooLarge"
  | "invalidFileType";

export type ValidatedUploadFile = {
  body: Uint8Array;
  contentType: string;
  extension: string;
};

export async function validateUploadFile(
  value: FormDataEntryValue | null,
  allowedTypes: readonly string[],
  maxBytes: number,
): Promise<
  { file: ValidatedUploadFile; error?: never } | { error: UploadFileError }
> {
  if (!(value instanceof File) || value.size === 0) {
    return { error: "noFileUploaded" };
  }
  if (value.size > maxBytes) {
    return { error: "fileTooLarge" };
  }

  const contentType = value.type;
  if (!allowedTypes.includes(contentType)) {
    return { error: "invalidFileType" };
  }

  const body = new Uint8Array(await value.arrayBuffer());
  if (!FILE_SIGNATURES[contentType]?.(body)) {
    return { error: "invalidFileType" };
  }

  return {
    file: {
      body,
      contentType,
      extension: FILE_EXTENSIONS[contentType],
    },
  };
}
