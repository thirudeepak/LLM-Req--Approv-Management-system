import { NextRequest } from "next/server";
import { handleAiExtract } from "@/backend/controllers/ai.controller";

export async function POST(req: NextRequest) {
  return handleAiExtract(req);
}
