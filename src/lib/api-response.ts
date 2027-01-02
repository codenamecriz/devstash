export interface ApiErrorResponse {
  success: false;
  error: string;
}

export function errorResponse(error: string, status: number): Response {
  return Response.json({ success: false, error } satisfies ApiErrorResponse, { status });
}
