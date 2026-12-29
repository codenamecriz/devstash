import { S3Client } from "@aws-sdk/client-s3";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  deleteStoredFile,
  deleteStoredUserFiles,
  getStoredFileInfo,
  isOwnFileKey,
  storeFile,
} from "@/lib/r2";

const send = vi.spyOn(S3Client.prototype, "send");

function sentInputs() {
  return send.mock.calls.map(([command]) => command.input);
}

beforeEach(() => {
  vi.stubEnv("R2_ACCOUNT_ID", "account");
  vi.stubEnv("R2_ACCESS_KEY_ID", "key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "secret");
  vi.stubEnv("R2_BUCKET_NAME", "bucket");
  send.mockImplementation(async () => ({}));
});

it("isOwnFileKey only accepts keys of the same user and type", () => {
  expect(isOwnFileKey("user-1", "image", "user-1/image/a.png")).toBe(true);
  expect(isOwnFileKey("user-1", "image", "user-1/file/a.pdf")).toBe(false);
  expect(isOwnFileKey("user-1", "image", "user-2/image/a.png")).toBe(false);
  expect(isOwnFileKey("user-1", "image", "user-10/image/a.png")).toBe(false);
});

it("stores a file under the user and reads its name back", async () => {
  const key = await storeFile("user-1", "file", new File(["hi"], "é notes.MD"), "text/markdown");

  expect(key).toMatch(/^user-1\/file\/[0-9a-f-]{36}\.md$/);
  const [input] = sentInputs() as { Metadata: Record<string, string> }[];
  expect(input).toMatchObject({ Bucket: "bucket", Key: key, ContentType: "text/markdown" });

  send.mockImplementation(async () => ({ ContentLength: 2, Metadata: input.Metadata }));
  expect(await getStoredFileInfo(key)).toEqual({ fileName: "é notes.MD", fileSize: 2 });
});

describe("deletes", () => {
  it("removes every page of the user's files", async () => {
    send
      .mockImplementationOnce(async () => ({
        Contents: [{ Key: "user-1/file/a" }],
        NextContinuationToken: "next",
      }))
      .mockImplementationOnce(async () => ({}))
      .mockImplementationOnce(async () => ({ Contents: [{ Key: "user-1/image/b" }] }));

    await deleteStoredUserFiles("user-1");

    expect(sentInputs()).toEqual([
      expect.objectContaining({ Prefix: "user-1/" }),
      expect.objectContaining({ Delete: { Objects: [{ Key: "user-1/file/a" }], Quiet: true } }),
      expect.objectContaining({ Prefix: "user-1/", ContinuationToken: "next" }),
      expect.objectContaining({ Delete: { Objects: [{ Key: "user-1/image/b" }], Quiet: true } }),
    ]);
  });

  it("only log when R2 fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    send.mockImplementation(async () => {
      throw new Error("r2 down");
    });

    await deleteStoredFile("user-1/file/a");
    await deleteStoredUserFiles("user-1");

    expect(log).toHaveBeenCalledTimes(2);
  });
});
