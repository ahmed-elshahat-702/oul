import "server-only";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

function getStorageConfig() {
  const bucket = process.env.S3_BUCKET || "assets";
  const endpoint =
    process.env.S3_ENDPOINT ||
    process.env.AWS_ENDPOINT_URL_S3 ||
    process.env.AWS_ENDPOINT_URL;
  const publicBaseUrl =
    process.env.S3_PUBLIC_BASE_URL ||
    (endpoint && bucket
      ? `${endpoint.replace(/\/$/, "")}/${bucket}`
      : undefined);
  const region =
    process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "us-east-1";

  if (!bucket || !endpoint || !publicBaseUrl) {
    throw new Error("Object storage is not configured");
  }

  return { bucket, endpoint, publicBaseUrl, region };
}

let client: S3Client | undefined;
function getClient(endpoint: string, region: string) {
  if (!client) {
    const accessKeyId =
      process.env.AWS_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID;
    const secretAccessKey =
      process.env.AWS_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY;

    client = new S3Client({
      endpoint,
      region,
      forcePathStyle: true,
      credentials:
        accessKeyId && secretAccessKey
          ? {
              accessKeyId,
              secretAccessKey,
            }
          : undefined,
    });
  }
  return client;
}

function publicUrl(baseUrl: string, key: string) {
  return `${baseUrl.replace(/\/$/, "")}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

/** Upload a browser-safe public asset to Neon Object Storage. */
export async function uploadPublicAsset({
  key,
  body,
  contentType,
}: {
  key: string;
  body: Uint8Array;
  contentType: string;
}) {
  const { bucket, endpoint, publicBaseUrl, region } = getStorageConfig();
  await getClient(endpoint, region).send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return publicUrl(publicBaseUrl, key);
}

/** Delete an asset from Neon Object Storage by URL or storage key. */
export async function deletePublicAsset(urlOrKey: string): Promise<boolean> {
  try {
    const { bucket, endpoint, publicBaseUrl, region } = getStorageConfig();
    let key = urlOrKey;
    const cleanBase = publicBaseUrl.replace(/\/$/, "");
    if (key.startsWith(cleanBase)) {
      key = key.slice(cleanBase.length).replace(/^\//, "");
      key = decodeURIComponent(key);
    }
    await getClient(endpoint, region).send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

