import { describe, expect, it } from "vitest";
import { validateUploadFile } from "@/lib/upload-validation";
import { FILE_BYTES, makeFile } from "@/tests/helpers/fixtures";

const ALL_TYPES = [
  "audio/mpeg",
  "audio/mp4",
  "audio/webm",
  "video/mp4",
  "video/webm",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

describe("lib/upload-validation", () => {
  it("returns noFileUploaded for missing, null or empty files", async () => {
    expect(await validateUploadFile(null, ALL_TYPES, 1000)).toEqual({ error: "noFileUploaded" });
    expect(await validateUploadFile("not-a-file", ALL_TYPES, 1000)).toEqual({
      error: "noFileUploaded",
    });
    expect(await validateUploadFile(makeFile(new Uint8Array(), "image/png"), ALL_TYPES, 1000)).toEqual({
      error: "noFileUploaded",
    });
  });

  it("returns fileTooLarge when exceeding maxBytes", async () => {
    const file = makeFile(FILE_BYTES.png, "image/png");
    expect(await validateUploadFile(file, ALL_TYPES, 3)).toEqual({ error: "fileTooLarge" });
  });

  it("rejects types not in the allow-list", async () => {
    const file = makeFile(FILE_BYTES.png, "image/png");
    expect(await validateUploadFile(file, ["image/jpeg"], 1000)).toEqual({
      error: "invalidFileType",
    });
  });

  it.each([
    ["audio/mpeg", FILE_BYTES.mp3Id3, "mp3"],
    ["audio/mpeg", FILE_BYTES.mp3Frame, "mp3"],
    ["audio/mp4", FILE_BYTES.mp4, "m4a"],
    ["audio/webm", FILE_BYTES.webm, "webm"],
    ["video/mp4", FILE_BYTES.mp4, "mp4"],
    ["video/webm", FILE_BYTES.webm, "webm"],
    ["image/jpeg", FILE_BYTES.jpeg, "jpg"],
    ["image/png", FILE_BYTES.png, "png"],
    ["image/webp", FILE_BYTES.webp, "webp"],
    ["image/gif", FILE_BYTES.gif, "gif"],
  ])("accepts valid %s with %s signature and maps extension %s", async (type, bytes, ext) => {
    const file = makeFile(bytes, type);
    const result = await validateUploadFile(file, ALL_TYPES, 1024 * 1024);
    expect(result.error).toBeUndefined();
    if (result.error) throw new Error("expected valid upload");
    expect(result.file.contentType).toBe(type);
    expect(result.file.extension).toBe(ext);
    expect(Array.from(result.file.body)).toEqual(Array.from(bytes));
  });

  it("rejects files whose bytes do not match the declared MIME signature", async () => {
    const spoofedPng = makeFile(new TextEncoder().encode("not a png"), "image/png");
    expect(await validateUploadFile(spoofedPng, ALL_TYPES, 1000)).toEqual({
      error: "invalidFileType",
    });

    const truncatedMp3 = makeFile(new Uint8Array([0x49, 0x44]), "audio/mpeg");
    expect(await validateUploadFile(truncatedMp3, ALL_TYPES, 1000)).toEqual({
      error: "invalidFileType",
    });

    const truncatedWebp = makeFile(new TextEncoder().encode("RIFFxxxxWAVE"), "image/webp");
    expect(await validateUploadFile(truncatedWebp, ALL_TYPES, 1000)).toEqual({
      error: "invalidFileType",
    });

    const truncatedGif = makeFile(new TextEncoder().encode("GIF00a"), "image/gif");
    expect(await validateUploadFile(truncatedGif, ALL_TYPES, 1000)).toEqual({
      error: "invalidFileType",
    });
  });

  it("rejects unknown content types even if in allow-list", async () => {
    const file = makeFile(new Uint8Array([1, 2, 3]), "application/pdf");
    expect(await validateUploadFile(file, ["application/pdf"], 1000)).toEqual({
      error: "invalidFileType",
    });
  });
});
