import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockAuthState = vi.hoisted(() => ({
  createUserMock: vi.fn(),
  updateUserByIdMock: vi.fn(),
  listUsersMock: vi.fn(),
  profileUpsertSingleMock: vi.fn(),
  profileMaybeSingleMock: vi.fn(),
  signInWithPasswordMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: vi.fn(() => ({
    auth: {
      admin: {
        createUser: mockAuthState.createUserMock,
        updateUserById: mockAuthState.updateUserByIdMock,
        listUsers: mockAuthState.listUsersMock,
      },
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: mockAuthState.profileMaybeSingleMock,
        })),
      })),
      upsert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: mockAuthState.profileUpsertSingleMock,
        })),
      })),
    })),
  })),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      signInWithPassword: mockAuthState.signInWithPasswordMock,
    },
  })),
}));

import { POST as demoLogin } from "@/app/api/auth/demo/route";
import { POST as registerCreator } from "@/app/api/auth/register/route";

describe("Auth Register & Demo Creator Routes", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key-value";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key-value";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns 503 SERVICE_NOT_CONFIGURED when Supabase env vars are missing", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const req = new NextRequest("http://localhost/api/auth/demo", {
      method: "POST",
    });
    const res = await demoLogin(req);
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body).toMatchObject({
      success: false,
      error: { code: "SERVICE_NOT_CONFIGURED" },
    });
  });

  it("rejects client-supplied role tampering or weak password on /api/auth/register", async () => {
    const req = new NextRequest("http://localhost/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        fullName: "Thiru Deepak",
        email: "thiru@example.com",
        password: "Password123!",
        role: "REVIEWER",
      }),
    });
    const res = await registerCreator(req);
    expect(res.status).toBe(400);
  });

  it("registers a Creator, provisions CREATOR profile, and signs in", async () => {
    mockAuthState.createUserMock.mockResolvedValue({
      data: { user: { id: "user-123" } },
      error: null,
    });
    mockAuthState.profileUpsertSingleMock.mockResolvedValue({
      data: {
        id: "user-123",
        full_name: "Thiru Deepak",
        email: "thiru@example.com",
        role: "CREATOR",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      error: null,
    });
    mockAuthState.signInWithPasswordMock.mockResolvedValue({ error: null });

    const req = new NextRequest("http://localhost/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        fullName: "Thiru Deepak",
        email: "thiru@example.com",
        password: "Password123!",
      }),
    });
    const res = await registerCreator(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.role).toBe("CREATOR");
    expect(mockAuthState.signInWithPasswordMock).toHaveBeenCalledTimes(1);
  });

  it("signs in as Demo Creator via POST /api/auth/demo", async () => {
    mockAuthState.profileMaybeSingleMock.mockResolvedValue({
      data: { id: "demo-id" },
      error: null,
    });
    mockAuthState.updateUserByIdMock.mockResolvedValue({ error: null });
    mockAuthState.profileUpsertSingleMock.mockResolvedValue({
      data: {
        id: "demo-id",
        full_name: "Demo Creator",
        email: "demo.creator@requestflow.app",
        role: "CREATOR",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      error: null,
    });
    mockAuthState.signInWithPasswordMock.mockResolvedValue({ error: null });

    const req = new NextRequest("http://localhost/api/auth/demo", {
      method: "POST",
    });
    const res = await demoLogin(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.role).toBe("CREATOR");
    expect(body.data.email).toBe("demo.creator@requestflow.app");
  });

  it("signs in as Demo Reviewer via POST /api/auth/demo with role REVIEWER", async () => {
    mockAuthState.profileMaybeSingleMock.mockResolvedValue({
      data: { id: "demo-rev-id" },
      error: null,
    });
    mockAuthState.updateUserByIdMock.mockResolvedValue({ error: null });
    mockAuthState.profileUpsertSingleMock.mockResolvedValue({
      data: {
        id: "demo-rev-id",
        full_name: "Demo Reviewer",
        email: "demo.reviewer@requestflow.app",
        role: "REVIEWER",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      error: null,
    });
    mockAuthState.signInWithPasswordMock.mockResolvedValue({ error: null });

    const req = new NextRequest("http://localhost/api/auth/demo", {
      method: "POST",
      body: JSON.stringify({ role: "REVIEWER" }),
    });
    const res = await demoLogin(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.role).toBe("REVIEWER");
    expect(body.data.email).toBe("demo.reviewer@requestflow.app");
  });

  it("rejects unsupported demo role values with 400", async () => {
    const req = new NextRequest("http://localhost/api/auth/demo", {
      method: "POST",
      body: JSON.stringify({ role: "ADMIN" }),
    });
    const res = await demoLogin(req);
    expect(res.status).toBe(400);
  });
});
