import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const mocks = vi.hoisted(() => {
  const send = vi.fn();
  const configs: any[] = [];
  const putInputs: any[] = [];
  const deleteInputs: any[] = [];
  const S3Client = vi.fn(function (this: any, config: any) {
    configs.push(config);
    this.config = config;
    this.send = send;
  });
  const PutObjectCommand = vi.fn(function (this: any, input: any) {
    putInputs.push(input);
    this.input = input;
  });
  const DeleteObjectCommand = vi.fn(function (this: any, input: any) {
    deleteInputs.push(input);
    this.input = input;
  });
  return { send, configs, putInputs, deleteInputs, S3Client, PutObjectCommand, DeleteObjectCommand };
});

vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: mocks.S3Client,
  PutObjectCommand: mocks.PutObjectCommand,
  DeleteObjectCommand: mocks.DeleteObjectCommand,
}));

async function loadModule() {
  vi.resetModules();
  return import("@/lib/s3-client");
}

const ENV_KEYS = [
  "S3_BUCKET",
  "S3_ENDPOINT",
  "S3_PUBLIC_BASE_URL",
  "AWS_ENDPOINT_URL_S3",
  "AWS_ENDPOINT_URL",
  "AWS_REGION",
  "AWS_DEFAULT_REGION",
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
];

describe("lib/s3-client", () => {
  beforeEach(() => {
    for (const key of ENV_KEYS) vi.stubEnv(key, "");
    mocks.send.mockReset();
    mocks.configs.length = 0;
    mocks.putInputs.length = 0;
    mocks.deleteInputs.length = 0;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("throws when object storage is not configured", async () => {
    const { uploadPublicAsset } = await loadModule();
    await expect(
      uploadPublicAsset({ key: "k", body: new Uint8Array([1]), contentType: "image/png" }),
    ).rejects.toThrow("Object storage is not configured");
  });

  it("uploads a public asset with the expected command input and returns an encoded URL", async () => {
    vi.stubEnv("S3_ENDPOINT", "https://storage.example");
    mocks.send.mockResolvedValue({});
    const { uploadPublicAsset } = await loadModule();

    const body = new Uint8Array([1, 2, 3]);
    const url = await uploadPublicAsset({
      key: "avatars/u 1/my file.png",
      body,
      contentType: "image/png",
    });

    expect(url).toBe("https://storage.example/assets/avatars/u%201/my%20file.png");
    expect(mocks.putInputs[0]).toMatchObject({
      Bucket: "assets",
      Key: "avatars/u 1/my file.png",
      ContentType: "image/png",
      CacheControl: "public, max-age=31536000, immutable",
    });
    expect(Array.from(mocks.putInputs[0].Body)).toEqual([1, 2, 3]);
    expect(mocks.configs[0]).toMatchObject({
      endpoint: "https://storage.example",
      region: "us-east-1",
      forcePathStyle: true,
      credentials: undefined,
    });
  });

  it("uses explicit bucket, public base URL, region and credentials", async () => {
    vi.stubEnv("S3_ENDPOINT", "https://storage.example");
    vi.stubEnv("S3_BUCKET", "my-bucket");
    vi.stubEnv("S3_PUBLIC_BASE_URL", "https://cdn.example/");
    vi.stubEnv("AWS_REGION", "eu-west-1");
    vi.stubEnv("S3_ACCESS_KEY_ID", "ak");
    vi.stubEnv("S3_SECRET_ACCESS_KEY", "sk");
    mocks.send.mockResolvedValue({});
    const { uploadPublicAsset } = await loadModule();

    const url = await uploadPublicAsset({
      key: "replies/a.png",
      body: new Uint8Array([1]),
      contentType: "image/png",
    });

    expect(url).toBe("https://cdn.example/replies/a.png");
    expect(mocks.configs[0]).toMatchObject({
      region: "eu-west-1",
      credentials: { accessKeyId: "ak", secretAccessKey: "sk" },
    });
  });

  it("falls back to AWS_ENDPOINT_URL and AWS credentials when S3_* are absent", async () => {
    vi.stubEnv("AWS_ENDPOINT_URL", "https://aws.example");
    vi.stubEnv("AWS_ACCESS_KEY_ID", "aws-ak");
    vi.stubEnv("AWS_SECRET_ACCESS_KEY", "aws-sk");
    mocks.send.mockResolvedValue({});
    const { uploadPublicAsset } = await loadModule();

    const url = await uploadPublicAsset({
      key: "a.png",
      body: new Uint8Array([1]),
      contentType: "image/png",
    });

    expect(url).toBe("https://aws.example/assets/a.png");
    expect(mocks.configs[0]).toMatchObject({
      endpoint: "https://aws.example",
      credentials: { accessKeyId: "aws-ak", secretAccessKey: "aws-sk" },
    });
  });

  it("deletes by public URL, stripping base and decoding the key", async () => {
    vi.stubEnv("S3_ENDPOINT", "https://storage.example");
    mocks.send.mockResolvedValue({});
    const { deletePublicAsset } = await loadModule();

    const ok = await deletePublicAsset(
      "https://storage.example/assets/avatars/u1/my%20file.png",
    );
    expect(ok).toBe(true);
    expect(mocks.deleteInputs[0]).toEqual({
      Bucket: "assets",
      Key: "avatars/u1/my file.png",
    });
  });

  it("deletes by raw storage key", async () => {
    vi.stubEnv("S3_ENDPOINT", "https://storage.example");
    mocks.send.mockResolvedValue({});
    const { deletePublicAsset } = await loadModule();

    expect(await deletePublicAsset("replies/u1/m1/file.png")).toBe(true);
    expect(mocks.deleteInputs[0]).toEqual({
      Bucket: "assets",
      Key: "replies/u1/m1/file.png",
    });
  });

  it("returns false and swallows errors when deletion fails", async () => {
    vi.stubEnv("S3_ENDPOINT", "https://storage.example");
    mocks.send.mockRejectedValue(new Error("s3 down"));
    const { deletePublicAsset } = await loadModule();

    expect(await deletePublicAsset("a.png")).toBe(false);
  });

  it("reuses the cached S3 client across calls", async () => {
    vi.stubEnv("S3_ENDPOINT", "https://storage.example");
    mocks.send.mockResolvedValue({});
    const { uploadPublicAsset, deletePublicAsset } = await loadModule();

    await uploadPublicAsset({ key: "a", body: new Uint8Array([1]), contentType: "image/png" });
    await deletePublicAsset("a");

    expect(mocks.S3Client).toHaveBeenCalledTimes(1);
  });
});
