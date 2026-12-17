import { handleGetMe } from "@/backend/controllers/auth.controller";

export async function GET() {
  return handleGetMe();
}
