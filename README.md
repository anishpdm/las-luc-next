# LMS Portal — Next.js + Supabase + Tailwind

A migration of the legacy **React (CRA) + Node/Express + MySQL** LMS to a single
**Next.js (App Router) + Supabase (Postgres/Auth/Storage) + Tailwind** codebase.

- Business logic is ported faithfully from the old Express controllers into
  Next.js **Route Handlers** (the `{ status, data }` response envelope is kept).
- Authentication is migrated to **Supabase Auth** with a `lms.profiles` table
  mapping each user to one of the legacy roles: `admin`, `admin_staff`,
  `college_staff`, `student`, `trainer`.
- The UI is rebuilt from scratch with a modern Tailwind design system.

---

## 1. Prerequisites

- Node.js 18.18+
- A Supabase project (free tier is fine) — or the Supabase CLI for local dev.

## 2. Install & configure

```bash
npm install
cp .env.local.example .env.local   # then fill in your Supabase keys
```

`.env.local` keys:

| Key | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API → `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Settings → API → `service_role` key (server only!) |

## 3. Create the database schema

Run the migrations (in order) in the Supabase **SQL Editor**, or via the CLI:

```bash
# Supabase SQL editor: paste each file
supabase/migrations/0001_schema.sql      # 32 tables (lms schema)
supabase/migrations/0002_auth_rls.sql    # profiles, roles, RLS, triggers
```

> The app lives in the **`lms`** Postgres schema. Expose it to the API:
> Supabase → Settings → API → **Exposed schemas** → add `lms`.

## 4. Import the legacy data

The original data lives in `lmsdb.sql` (MySQL). It has already been converted to
a Postgres data file by `supabase/convert_data.py`:

```bash
# (re)generate if the dump changes:
python3 supabase/convert_data.py /path/to/lmsdb.sql   # -> migrations/0003_data.sql
```

Load it **after** `0001_schema.sql` (run `0002_auth_rls.sql` too). Easiest via psql:

```bash
psql "postgresql://postgres:<pwd>@db.<ref>.supabase.co:5432/postgres" \
  -f supabase/migrations/0003_data.sql
```

It covers all 31 data tables (positional inserts, `standard_conforming_strings
= off` so MySQL escapes load verbatim) and resets every identity sequence at the
end. There are no FK constraints, so insert order is irrelevant.

### Provision logins for migrated users

Legacy `bcrypt` passwords are **not** reused — Supabase Auth manages its own
hashing. After the data import, create auth accounts for everyone:

```bash
SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_ROLE_KEY \
DEFAULT_PASSWORD='Change@123' \
node supabase/seed/provision-auth.mjs
```

This walks `admin`, `admin_staff`, `college_staff`, `student`, `trainersinfo`,
creates a Supabase Auth user for each (role + `ref_id` in metadata, so the
trigger builds the `profiles` row), and sets one temporary password. Users then
sign in and reset it via "forgot password".

## 5. Seed an admin login

```bash
SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_ROLE_KEY \
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='Str0ng!Pass' \
node supabase/seed/create-admin.mjs
```

## 6. Run

```bash
npm run dev      # http://localhost:3000
```

Sign in at `/admin/login` with the seeded credentials.

---

## Architecture

```
src/
  app/
    page.tsx                     # portal picker (4 roles)
    (admin|admin-staff|college-staff|student)/
      login/  layout.tsx  dashboard/   # role portals (guarded by requireRole)
    admin/colleges/                    # ✅ fully ported vertical slice
    api/lms/colleges/                  # ported Express endpoints → route handlers
  components/
    ui/        # Tailwind design system: AppShell, Sidebar, Topbar, DataTable…
    admin/     # admin feature components
    auth/      # LoginCard (Supabase Auth)
  lib/
    supabase/  # client (browser), server (RLS), admin (service role)
    auth.ts    # getProfile / requireRole
    validate.ts# validators ported 1:1 from data.validate.js
    api.ts     # { status, data } envelope + audit log helpers
supabase/
  migrations/  # 0001 schema, 0002 auth+rls
  seed/        # create-admin.mjs
```

### Auth & roles

Supabase Auth holds credentials. On signup the `on_auth_user_created` trigger
writes a `lms.profiles` row using `user_metadata.role` / `ref_id`. Each portal’s
`LoginCard` verifies the signed-in user’s role matches the portal.

### Business logic = Route Handlers

Each legacy `*.controller.js` export becomes a route handler under
`src/app/api/lms/**`. They run with the **service-role** Supabase client
(bypassing RLS, like the old Express app talking straight to MySQL), keep the
same validation, and preserve the `{ status, data }` responses.

---

## Migration status

| Area | Status |
| --- | --- |
| DB schema (32 tables) → Postgres | ✅ `0001_schema.sql` |
| Auth + roles + RLS | ✅ `0002_auth_rls.sql` |
| Design system / shared UI | ✅ |
| 4-role portal scaffolding + guarded routes | ✅ |
| **Admin → Colleges** (list / create / edit / soft-delete) | ✅ proven slice |
| **Admin → Batches** (CRUD + registration toggle) | ✅ |
| **Admin → Sessions** (batch-scoped CRUD + cancel + attendance seeding) | ✅ |
| **Admin → Tasks** (session-scoped CRUD) | ✅ |
| **Admin → Trainers** (CRUD, bcrypt password) | ✅ |
| **Admin → Students** (batch-scoped roster + community-manager toggle) | ✅ |
| **Admin → Admin Staff** (CRUD + Supabase Auth account) | ✅ |
| **Admin → College Staff** (CRUD + Supabase Auth account) | ✅ |
| **Admin → Notifications** (send to a batch) | ✅ |
| **Admin → Activity Logs** (admin-staff / college-staff / student) | ✅ |
| **Admin → Refunds** (approve → initiate workflow + reject + successful list) | ✅ |
| **Admin portal — COMPLETE** | ✅ |
| **College Staff portal** (dashboard, batches, students, verify, sessions) | ✅ |
| **Admin Staff portal** (materials CRUD + task evaluation) | ✅ |
| **Student portal** (sessions, tasks+submit, materials, attendance, refund, profile) | ✅ |
| **Legacy MySQL data → Postgres** (`0003_data.sql`) | ✅ |
| **Auth provisioning for migrated users** (`provision-auth.mjs`) | ✅ |
| **All four role portals — COMPLETE** | ✅ |
| Integrations: S3→Supabase Storage, SendGrid email, Firebase push, WhatsApp, Razorpay/PDF | ⏳ to port |

### How to port the next module (the repeatable pattern)

1. **Route handlers** in `src/app/api/lms/<entity>/` — copy the validation +
   logic from the matching `app/controllers/<entity>.controller.js`, swapping the
   `db.query(...)` calls for the service-role Supabase client. Keep statuses.
2. **List page** (server component) reads via the admin client and renders a
   `DataTable` (see `admin/colleges/page.tsx` + `CollegesTable.tsx`).
3. **Form** client component posting to the handlers (see `CollegeForm.tsx`).
4. Add the nav item (already present in `admin/layout.tsx`) and delete the stub.

### Integration notes

- **File uploads**: legacy used multer→S3. Replace with Supabase Storage
  (`supabase.storage.from('uploads').upload(...)`); store the public URL in the
  same `*Image` / `uploadFile` columns. `next.config.mjs` already allow-lists
  `*.supabase.co` and `*.amazonaws.com` for `next/image`.
- **Email**: the old SendGrid/Nodemailer calls are marked `TODO(email)` in the
  handlers — wire up your provider in `src/lib/` and call from the handler.
- **Push / WhatsApp / payments**: port as additional route handlers + a small
  server lib; they are independent of the UI rebuild.
