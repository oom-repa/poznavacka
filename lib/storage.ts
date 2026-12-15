import { DeleteObjectCommand, GetObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Neon Object Storage (S3 API), privátní bucket. Prohlížeč dostává jen krátkodobé presigned URL,
// které server vydá až po kontrole vlastníka (soubory leží pod <userId>/).

const EXPIRES_IN = 300; // 5 minut

let instance: S3Client | undefined;

function s3() {
  instance ??= new S3Client({
    endpoint: process.env.STORAGE_ENDPOINT,
    region: process.env.STORAGE_REGION || "eu-central-1",
    credentials: {
      accessKeyId: process.env.STORAGE_ACCESS_KEY_ID!,
      secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY!,
    },
    forcePathStyle: true,
  });
  return instance;
}

const bucket = () => process.env.STORAGE_BUCKET || "nalezy";

/** Patří soubor přihlášenému uživateli? */
export const ownsKey = (userId: string, key: string) => key.startsWith(`${userId}/`) && !key.includes("..");

export function uploadUrl(key: string) {
  return getSignedUrl(s3(), new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: "image/jpeg" }), {
    expiresIn: EXPIRES_IN,
  });
}

export function photoUrl(key: string) {
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: bucket(), Key: key }), { expiresIn: EXPIRES_IN });
}

export async function readObject(key: string) {
  const response = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  return Buffer.from(await response.Body!.transformToByteArray());
}

export async function putObject(key: string, body: Buffer, contentType: string) {
  await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: body, ContentType: contentType }));
}

/** Smaže všechny soubory pod prefixem (např. `<userId>/` při přegenerování demo dat). */
export async function deletePrefix(prefix: string) {
  if (!prefix.endsWith("/") || prefix.length < 2) throw new Error("Neplatný prefix");
  let token: string | undefined;
  do {
    const page = await s3().send(new ListObjectsV2Command({ Bucket: bucket(), Prefix: prefix, ContinuationToken: token }));
    for (const item of page.Contents ?? []) {
      if (item.Key) await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: item.Key }));
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
}
