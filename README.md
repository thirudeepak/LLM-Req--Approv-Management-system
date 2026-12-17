# RequestFlow — AI-Powered Request Management & Approval System

RequestFlow is an enterprise Request Management and Approval System built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth + RLS)**, **Zod**, and **configurable LLM structured extraction** (OpenAI or Gemini).

It enforces strict separation between frontend presentation and backend business logic, backend-verified role-based access control (RBAC), atomic PostgreSQL state transitions with immutable audit history, and a restrained monochrome enterprise SaaS interface.

---

## 1. Key Features

- **Role-Separated Experiences**:
  - **Creator Dashboard (`/creator`)**: Summary metrics, search, status filtering, sorting, pagination, manual & AI-assisted Draft creation, Draft editing, Draft submission, and eligible request cancellation.
  - **Reviewer Dashboard (`/reviewer`)**: Dedicated approval queue with submitted/pending/approved/rejected metrics, creator attribution, approval confirmation, and rejection with mandatory validated reason.
  - **Request Details & Audit Trail (`/requests/[id]`)**: Full metadata, AI-extracted attributes, rejection reason banner, and chronological status history timeline.
- **Strict Workflow Engine (`canTransition`)**:
  - Enforces `DRAFT → SUBMITTED | CANCELLED` and `SUBMITTED → APPROVED | REJECTED | CANCELLED`.
  - Terminal states (`APPROVED`, `REJECTED`, `CANCELLED`) cannot be reopened or transitioned further.
- **Atomic PostgreSQL Persistence & Concurrency Protection**:
  - Row-level locking (`SELECT ... FOR UPDATE`) and optimistic `version` checks inside `SECURITY DEFINER` PostgreSQL RPCs update `requests` and insert `request_status_history` atomically.
- **AI-Assisted Structured Extraction (`/api/ai/extract`)**:
  - Converts natural-language descriptions into Zod-validated structured JSON (`title`, `description`, `category`, `budget`, `currency`, `priority`) for user review before saving as a Draft.
- **Defense-in-Depth Security**:
  - Server-side Supabase Auth cookie verification, trusted database `profiles.role` lookup, strict Zod `.strict()` payload validation, PostgreSQL Row Level Security (RLS), and sliding-window rate limiting on AI endpoints.

---

## 2. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React |
| Backend | Next.js Route Handlers, TypeScript Service/Repository/Controller layers, Zod |
| Database & Auth | Supabase, PostgreSQL, Supabase Auth (`@supabase/ssr`), Row Level Security (RLS) |
| AI Integration | Configurable OpenAI (`gpt-4o-mini`) or Gemini (`gemini-3.5-flash-lite`) JSON schema extraction + Zod |
| Testing | Vitest (unit, API route integration, end-to-end workflow tests) |
| Deployment | Vercel (Next.js) + Supabase (PostgreSQL & Auth) |

---

## 3. Architecture Overview

RequestFlow maintains strict separation of concerns across `src/frontend/`, `src/backend/`, and `src/app/`:

1. **`src/app/api/**` (Thin Route Handlers)**: Parse route params and delegate immediately to backend controllers.
2. **`src/backend/controllers/`**: Parse JSON, run Zod input schemas, call `requireAuth()`, and return standardized API responses.
3. **`src/backend/services/`**: Contain business logic, coordinate workflow validation, authorization checks, and AI schema verification.
4. **`src/backend/workflows/`**: Single source of truth for `canTransition(currentStatus, nextStatus)` and `authorizeRequestAction(...)`.
5. **`src/backend/repositories/`**: Encapsulate all PostgreSQL / Supabase queries and atomic RPC calls.
6. **`src/frontend/`**: Communicates exclusively with `/api/*` via typed HTTP clients (`src/frontend/services/request.api.ts`). Never imports backend repositories, admin clients, or database keys.

---

## 4. Folder Structure

```text
├── public/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx
│   │   │   ├── creator/page.tsx
│   │   │   ├── reviewer/page.tsx
│   │   │   └── requests/
│   │   │       ├── new/page.tsx
│   │   │       └── [id]/page.tsx
│   │   ├── api/
│   │   │   ├── auth/me/route.ts
│   │   │   ├── requests/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/
│   │   │   │       ├── route.ts
│   │   │   │       ├── submit/route.ts
│   │   │   │       ├── approve/route.ts
│   │   │   │       ├── reject/route.ts
│   │   │   │       ├── cancel/route.ts
│   │   │   │       └── history/route.ts
│   │   │   └── ai/extract/route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── frontend/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── creator/
│   │   │   ├── reviewer/
│   │   │   └── requests/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   └── services/
│   ├── backend/
│   │   ├── controllers/
│   │   ├── errors/
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── services/
│   │   ├── validations/
│   │   └── workflows/
│   ├── lib/
│   │   ├── ai/extractor.ts
│   │   ├── supabase/
│   │   └── utils/
│   └── types/index.ts
├── supabase/
│   ├── migrations/001_initial_schema.sql
│   └── seed.sql
├── tests/
│   ├── helpers/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

---

## 5. Database Schema (`supabase/migrations/001_initial_schema.sql`)

### `public.profiles`
- `id` (`UUID`, PK, FK → `auth.users.id` ON DELETE CASCADE)
- `full_name` (`TEXT`, min 2 chars)
- `email` (`TEXT`, unique)
- `role` (`public.user_role`: `'CREATOR' | 'REVIEWER'`, default `'CREATOR'`)
- `created_at`, `updated_at` (`TIMESTAMPTZ`)

### `public.requests`
- `id` (`UUID`, PK)
- `title` (`TEXT`, 3–200 chars), `description` (`TEXT`, 10–5000 chars)
- `status` (`public.request_status`: `'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'CANCELLED'`)
- `created_by` (`UUID`, FK → `profiles.id`)
- `created_at`, `updated_at`, `submitted_at`, `reviewed_at` (`TIMESTAMPTZ`)
- `reviewed_by` (`UUID`, nullable FK → `profiles.id`)
- `rejection_reason` (`TEXT`, required by `CHECK` constraint when `status = 'REJECTED'`)
- Optional AI-extracted attributes: `category`, `budget` (`NUMERIC(14,2)`), `currency`, `priority` (`LOW | MEDIUM | HIGH | URGENT`), `ai_extracted_data` (`JSONB`)
- `version` (`INTEGER`, default `1`) for optimistic concurrency control

### `public.request_status_history`
- `id` (`UUID`, PK)
- `request_id` (`UUID`, FK → `requests.id` ON DELETE CASCADE)
- `previous_status` (`public.request_status`, nullable)
- `new_status` (`public.request_status`)
- `changed_by` (`UUID`, FK → `profiles.id`)
- `comment` (`TEXT`, nullable)
- `created_at` (`TIMESTAMPTZ`)

### Atomic RPCs & Triggers
- `handle_new_user()`: Automatically creates a `profiles` row on `auth.users` signup with `role = 'CREATOR'`.
- `prevent_role_self_escalation()`: Blocks `authenticated` or `anon` roles from altering `profiles.role`.
- `create_request_with_history(...)`: Atomically inserts a `DRAFT` request and initial history record.
- `transition_request_status(...)`: Acquires `FOR UPDATE` row lock, verifies actor role, ownership, version, and transition matrix, updates `requests`, and inserts `request_status_history` in one transaction.

---

## 6. Authentication & Role-Based Permissions

- **Authentication**: Supabase Auth manages email/password login and HTTP-only session cookies via `@supabase/ssr`.
- **Trusted Role Resolution**: Every protected Route Handler and Server Component calls `requireAuth()`, which validates the Supabase session and fetches `role` directly from `public.profiles` in PostgreSQL. Client-supplied roles are never trusted.
- **Role Matrix**:

| Capability | Creator | Reviewer |
| --- | :---: | :---: |
| Create Draft / Use AI Extraction | Yes | No |
| Edit Own Draft | Yes | No |
| View Own Requests & History | Yes | N/A |
| View Submitted & Reviewed Requests | Own only | Yes (never unpublished Drafts) |
| Submit Own Draft | Yes | No |
| Cancel Own Draft or Submitted | Yes | No |
| Approve / Reject Submitted | No | Yes |

---

## 7. Request Status Workflow

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Creator creates request
    DRAFT --> SUBMITTED: Creator submits
    DRAFT --> CANCELLED: Creator cancels
    SUBMITTED --> APPROVED: Reviewer approves
    SUBMITTED --> REJECTED: Reviewer rejects (reason required)
    SUBMITTED --> CANCELLED: Creator cancels before approval
    APPROVED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

All transitions pass through `canTransition(currentStatus, nextStatus)` in `src/backend/workflows/request-workflow.ts` as well as PostgreSQL enforcement in `transition_request_status`.

---

## 8. AI Structured Extraction

- **Endpoint**: `POST /api/ai/extract` (Creator role only, sliding-window rate limit: 15 requests/min per user).
- **Provider Support**: Configurable via `LLM_PROVIDER` (`openai` or `gemini`) and `LLM_API_KEY` (server-side only).
- **Validation & Safety**:
  - Uses provider-native structured JSON schema outputs + `AbortController` timeout (`LLM_TIMEOUT_MS`, default `15000` ms).
  - Parses and validates output strictly with `aiExtractedOutputSchema` (Zod).
  - Handles malformed JSON (`422`), missing/invalid fields (`422`), timeouts (`504`), and upstream errors (`502`).
  - Extracted fields populate an editable form in the UI; the AI never saves, submits, or approves requests automatically.

---

## 9. API Documentation

All responses follow a consistent JSON envelope:

Success:
```json
{
  "success": true,
  "message": "Request submitted successfully",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Invalid status transition",
  "error": {
    "code": "INVALID_TRANSITION",
    "details": []
  }
}
```

### Endpoints

| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Registers a new Creator account (server-enforced `CREATOR` role) and starts session |
| `POST` | `/api/auth/demo` | Public | Provisions/signs in dedicated Demo Creator or Demo Reviewer (`{ "role": "CREATOR" \| "REVIEWER" }`) |
| `GET` | `/api/auth/me` | Any authenticated | Returns authenticated user profile and role |
| `POST` | `/api/requests` | Creator | Creates a new `DRAFT` request |
| `GET` | `/api/requests` | Creator / Reviewer | Lists scoped requests (`search`, `status`, `sortBy`, `sortOrder`, `page`, `pageSize`) |
| `GET` | `/api/requests/[id]` | Owner / Reviewer* | Retrieves single request details (*Reviewers cannot view Drafts) |
| `PATCH` | `/api/requests/[id]` | Creator (owner) | Edits editable fields on a `DRAFT` request |
| `PATCH` | `/api/requests/[id]/submit` | Creator (owner) | Transitions `DRAFT → SUBMITTED` |
| `PATCH` | `/api/requests/[id]/approve` | Reviewer | Transitions `SUBMITTED → APPROVED` |
| `PATCH` | `/api/requests/[id]/reject` | Reviewer | Transitions `SUBMITTED → REJECTED` (`rejectionReason` required) |
| `PATCH` | `/api/requests/[id]/cancel` | Creator (owner) | Transitions `DRAFT | SUBMITTED → CANCELLED` |
| `GET` | `/api/requests/[id]/history` | Owner / Reviewer* | Retrieves chronological `request_status_history` |
| `POST` | `/api/ai/extract` | Creator | Extracts structured request JSON from natural language |

---

## 10. Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
LLM_PROVIDER=openai
LLM_API_KEY=your-llm-api-key
LLM_MODEL=
LLM_TIMEOUT_MS=15000
```

Never expose `SUPABASE_SERVICE_ROLE_KEY` or `LLM_API_KEY` to the browser or commit `.env.local`.

---

## 11. Local Installation & Database Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Create a Supabase project** and run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor (or via `supabase db push`).
3. **Configure `.env.local`** using `.env.example`.
4. **Create Creator & Reviewer test accounts**:
   - Register two users via `/register` (both default to `CREATOR`).
   - Promote one user to `REVIEWER` in the Supabase SQL Editor (`supabase/seed.sql`):
     ```sql
     UPDATE public.profiles SET role = 'REVIEWER' WHERE email = 'reviewer@company.com';
     ```
5. **Run the development server**:
   ```bash
   npm run dev
   ```

---

## 12. Testing & Verification Commands

```bash
# Run unit, integration, and e2e test suites (Vitest)
npm test

# TypeScript strict type checking
npm run typecheck

# ESLint check
npm run lint

# Production build verification
npm run build
```

---

## 13. Deployment Instructions (Vercel + Supabase)

1. **Supabase Setup**:
   - Apply `supabase/migrations/001_initial_schema.sql` to your production Supabase PostgreSQL instance.
   - Verify RLS is enabled on `profiles`, `requests`, and `request_status_history`.
   - Under **Authentication → URL Configuration**, set **Site URL** to your Vercel domain (e.g., `https://requestflow.vercel.app`) and add `https://requestflow.vercel.app/**` to **Redirect URLs**.
2. **Vercel Setup**:
   - Push the repository to GitHub and import it into Vercel.
   - Add all environment variables from `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`, `LLM_PROVIDER`, `LLM_API_KEY`).
   - Deploy and verify both Creator and Reviewer login, Draft creation, AI extraction, submission, and approval/rejection workflows in production.

---

## 14. Assumptions, Design Decisions & Known Limitations

- **Reviewer Provisioning**: New registrations always default to `CREATOR` via database trigger so self-signup cannot grant approval authority. Reviewers are promoted administratively in SQL or via service-role management.
- **Draft Visibility**: Reviewers only see requests that have been submitted (`submitted_at IS NOT NULL`), keeping unpublished Creator Drafts private.
- **Rate Limiting**: AI extraction rate limiting uses an in-memory sliding window (`src/lib/utils/rate-limit.ts`), which is effective per server instance. For multi-region serverless scale, replacing this store with Upstash Redis / Supabase rate tables is recommended.
- **Currency & Budget**: Optional AI-extracted fields (`category`, `budget`, `currency`, `priority`) remain optional on manual requests so standard non-monetary requests can be created without friction.
