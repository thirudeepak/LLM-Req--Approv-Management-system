import { NextRequest } from "next/server";
import { handleGetRequestHistory } from "@/backend/controllers/request.controller";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return handleGetRequestHistory(id);
}
