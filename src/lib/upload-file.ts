import type { UploadItemType } from "@/lib/constants/item-types";
import type { UploadResponse } from "@/types/items";

const UPLOAD_ERROR = "Could not upload this file. Please try again.";

// XMLHttpRequest because fetch can't report upload progress. Never rejects.
export function uploadFile(
  type: UploadItemType,
  file: File,
  onProgress: (percent: number) => void,
): Promise<UploadResponse> {
  const form = new FormData();
  form.set("type", type);
  form.set("file", file);

  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    request.responseType = "json";
    request.upload.onprogress = ({ loaded, total }) =>
      onProgress(total ? Math.round((loaded / total) * 100) : 0);
    // The response is null when it isn't JSON, e.g. an error page from the host
    request.onload = () => resolve(request.response ?? { success: false, error: UPLOAD_ERROR });
    request.onerror = () => resolve({ success: false, error: UPLOAD_ERROR });
    request.open("POST", "/api/upload");
    request.send(form);
  });
}
