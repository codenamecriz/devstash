import { auth } from "@/auth";
import { isFileItemType } from "@/lib/constants/item-types";
import { storeFile } from "@/lib/r2";
import { getUploadContentType, getUploadError, UPLOAD_RULES } from "@/lib/uploads";
import type { UploadResponse } from "@/types/items";

// Room for the multipart boundaries and headers around the file
const FORM_OVERHEAD = 64 * 1024;
const MAX_REQUEST_SIZE =
  Math.max(...Object.values(UPLOAD_RULES).map(({ maxSize }) => maxSize)) + FORM_OVERHEAD;

function errorResponse(error: string, status: number) {
  return Response.json({ success: false, error } satisfies UploadResponse, { status });
}

// Stores the file; the item itself is created afterwards with the returned key
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse("Your session has ended. Please sign in again.", 401);
  }

  // Checked before the body is read into memory
  const contentLength = Number(request.headers.get("content-length"));
  if (!contentLength) return errorResponse("The upload has no size", 411);
  if (contentLength > MAX_REQUEST_SIZE) return errorResponse("This file is too large", 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorResponse("Invalid upload", 400);
  }

  const type = form.get("type");
  const file = form.get("file");
  if (typeof type !== "string" || !isFileItemType(type) || !(file instanceof File)) {
    return errorResponse("Invalid upload", 400);
  }

  const uploadError = getUploadError(type, file);
  const contentType = getUploadContentType(type, file.name);
  if (uploadError || !contentType) return errorResponse(uploadError ?? "Invalid upload", 400);

  try {
    const key = await storeFile(session.user.id, type, file, contentType);
    return Response.json({ success: true, data: { key } } satisfies UploadResponse, {
      status: 201,
    });
  } catch (error) {
    console.error("Failed to upload file:", error);
    return errorResponse("Could not upload this file. Please try again.", 500);
  }
}
