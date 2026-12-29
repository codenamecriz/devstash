import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  NoSuchKey,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

import type { UploadItemType } from "@/lib/constants/item-types";
import { getFileExtension } from "@/lib/uploads";

interface StoredFileInfo {
  fileName: string;
  fileSize: number;
}

let r2: { client: S3Client; bucket: string } | undefined;

function getR2() {
  if (r2) return r2;

  const {
    R2_ACCOUNT_ID: accountId,
    R2_ACCESS_KEY_ID: accessKeyId,
    R2_SECRET_ACCESS_KEY: secretAccessKey,
    R2_BUCKET_NAME: bucket,
  } = process.env;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("Cloudflare R2 is not configured. Add the R2_* variables to your .env file.");
  }

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
  r2 = { client, bucket };
  return r2;
}

// Keys start with the owner's id, so ownership can be checked from the key alone
export function isOwnFileKey(userId: string, type: UploadItemType, key: string): boolean {
  return key.startsWith(`${userId}/${type}/`);
}

export async function storeFile(
  userId: string,
  type: UploadItemType,
  file: File,
  contentType: string,
): Promise<string> {
  const { client, bucket } = getR2();
  const key = `${userId}/${type}/${crypto.randomUUID()}${getFileExtension(file.name)}`;

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: new Uint8Array(await file.arrayBuffer()),
      ContentType: contentType,
      // Metadata only allows ASCII
      Metadata: { filename: Buffer.from(file.name).toString("base64url") },
    }),
  );
  return key;
}

// Null when there is no file with this key
export async function getStoredFileInfo(key: string): Promise<StoredFileInfo | null> {
  const { client, bucket } = getR2();
  try {
    const { ContentLength, Metadata } = await client.send(
      new HeadObjectCommand({ Bucket: bucket, Key: key }),
    );
    return {
      fileName: Buffer.from(Metadata?.filename ?? "", "base64url").toString(),
      fileSize: ContentLength ?? 0,
    };
  } catch (error) {
    if (error instanceof NotFound) return null;
    throw error;
  }
}

// Null when there is no file with this key
export async function readStoredFile(key: string) {
  const { client, bucket } = getR2();
  try {
    const { Body, ContentLength } = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: key }),
    );
    return Body ? { stream: Body.transformToWebStream(), size: ContentLength } : null;
  } catch (error) {
    if (error instanceof NoSuchKey) return null;
    throw error;
  }
}

// The deletes below only log failures: they run after the item or account is already gone,
// so the worst case is a leftover file nobody can reach
export async function deleteStoredFile(key: string): Promise<void> {
  try {
    const { client, bucket } = getR2();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  } catch (error) {
    console.error("Failed to delete file from R2:", error);
  }
}

// Also removes uploads that never became an item
export async function deleteStoredUserFiles(userId: string): Promise<void> {
  try {
    const { client, bucket } = getR2();
    let continuationToken: string | undefined;

    do {
      const page = await client.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: `${userId}/`,
          ContinuationToken: continuationToken,
        }),
      );
      const objects = (page.Contents ?? []).map(({ Key }) => ({ Key }));
      if (objects.length > 0) {
        const { Errors } = await client.send(
          new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: objects, Quiet: true } }),
        );
        if (Errors?.length) console.error("Failed to delete some files from R2:", Errors);
      }
      continuationToken = page.NextContinuationToken;
    } while (continuationToken);
  } catch (error) {
    console.error("Failed to delete the user's files from R2:", error);
  }
}
