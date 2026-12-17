import { NextRequest } from "next/server";
import { handleRegisterCreator } from "@/backend/controllers/auth.controller";

export async function POST(req: NextRequest) {
  return handleRegisterCreator(req);
}
