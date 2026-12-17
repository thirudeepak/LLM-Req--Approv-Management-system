import { NextRequest } from "next/server";
import {
  handleGetRequest,
  handleUpdateDraft,
} from "@/backend/controllers/request.controller";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return handleGetRequest(id);
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return handleUpdateDraft(req, id);
}
