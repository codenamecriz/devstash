import { auth } from "@/auth";
import { getItemDetail, type ItemDetail } from "@/lib/db/items";
import type { ItemDetailResponse } from "@/types/items";

function errorResponse(error: string, status: number) {
  return Response.json({ success: false, error } satisfies ItemDetailResponse, { status });
}

export async function GET(_request: Request, { params }: RouteContext<"/api/items/[id]">) {
  const session = await auth();
  if (!session?.user?.id) {
    return errorResponse("Your session has ended. Please sign in again.", 401);
  }

  const { id } = await params;

  try {
    const item = await getItemDetail(session.user.id, id);
    if (!item) return errorResponse("This item could not be found.", 404);

    return Response.json({ success: true, data: item } satisfies ItemDetailResponse<ItemDetail>);
  } catch (error) {
    console.error("Failed to load item:", error);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}
