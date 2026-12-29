import { auth } from "@/auth";
import { getItemFile } from "@/lib/db/items";
import { readStoredFile } from "@/lib/r2";
import { getContentDisposition, getUploadContentType } from "@/lib/uploads";

function errorResponse(error: string, status: number) {
  return Response.json({ success: false, error }, { status });
}

// Streams the item's file from R2. Images are shown inline unless ?download is set;
// everything else always downloads.
export async function GET(request: Request, { params }: RouteContext<"/api/items/[id]/file">) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse("Your session has ended. Please sign in again.", 401);
  }

  const { id } = await params;

  try {
    const item = await getItemFile(session.user.id, id);
    const file = item && (await readStoredFile(item.key));
    if (!item || !file) return errorResponse("This file could not be found.", 404);

    const imageType = getUploadContentType("image", item.fileName);
    const contentType = imageType ?? getUploadContentType("file", item.fileName);
    const isInline = imageType && !new URL(request.url).searchParams.has("download");

    const headers = new Headers({
      "Content-Type": contentType ?? "application/octet-stream",
      "Content-Disposition": getContentDisposition(
        isInline ? "inline" : "attachment",
        item.fileName,
      ),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // An SVG opened directly in a tab must not run scripts on this origin
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    });
    if (file.size !== undefined) headers.set("Content-Length", String(file.size));

    return new Response(file.stream, { headers });
  } catch (error) {
    console.error("Failed to load file:", error);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}
