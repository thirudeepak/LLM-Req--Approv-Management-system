import { handleDemoCreatorLogin } from "@/backend/controllers/auth.controller";

export async function POST() {
  return handleDemoCreatorLogin();
}
