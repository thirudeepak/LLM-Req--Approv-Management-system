import { NextRequest } from "next/server";
import {
  handleCreateRequest,
  handleListRequests,
} from "@/backend/controllers/request.controller";

export async function GET(req: NextRequest) {
  return handleListRequests(req);
}

export async function POST(req: NextRequest) {
  return handleCreateRequest(req);
}
