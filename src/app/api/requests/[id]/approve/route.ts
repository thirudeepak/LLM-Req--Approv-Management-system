import { NextRequest } from "next/server";
import { handleApproveRequest } from "@/backend/controllers/request.controller";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return handleApproveRequest(req, id);
}
