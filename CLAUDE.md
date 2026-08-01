# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start Next.js dev server on port **30000** (the `predev` hook kills any process already listening on 30000 via PowerShell first).
- `npm run build` — production build.
- `npm start` — serve production build on `0.0.0.0:30000`.
- `npm run lint` — Next.js ESLint.

There is no test suite. The app is a UI prototype with no backend; all "persistence" is browser `localStorage`.

## Architecture

Next.js **App Router** + React 19 + TypeScript + Ant Design 5 (antd) + Tailwind CSS. This is a **sample-request tracking prototype for a garment manufacturer** — no server, no database. Nearly every page is a client component (`'use client'`); the import alias `@/*` maps to the repo root (see [tsconfig.json](tsconfig.json)).

### Fake-data backend (localStorage overlay)

There is no API. The base dataset lives in [lib/data.ts](lib/data.ts) (`SAMPLE_REQUESTS` plus all the dropdown option lists and the person pools per department). Mutations are layered on top via [lib/requestStore.ts](lib/requestStore.ts), which keeps three localStorage keys:

- `req:overrides` — `Record<id, Partial<SampleRequest>>`, edits to base or created requests
- `req:new` — array of newly created requests (ids like `SR-2026-6001`)
- `req:deleted` — array of deleted ids

`getAllRequests()` merges these: created records prepend the base list, deleted ids are filtered out, overrides are spread on top. Use `useAllRequests()` / `useRequest(id)` in components — they re-render on the custom `sr:requests-changed` event **and** the cross-tab `storage` event. Any code that writes must go through `saveRequest` / `createRequest` / `deleteRequest` so the change event fires.

Other localStorage-backed state follows the same event pattern: session ([lib/useSession.ts](lib/useSession.ts), key `sr:session`), notification confirmations ([lib/notifications.ts](lib/notifications.ts), key `notif:confirmed`), and the generic `useLocalStorageState` hook ([lib/storage.ts](lib/storage.ts)). All reads are guarded for SSR (`typeof window === 'undefined'`) and only run after mount to avoid hydration mismatches.

### Auth & role-based access (client-only)

"Login" is just picking a role + identity from fixed pools ([app/login](app/login/page.tsx)); no real auth. [lib/session.ts](lib/session.ts) defines 6 `Role`s (`mer`, `pattern-manager`, `pattern-staff`, `smv-manager`, `smv-staff`, `sample-manager`) mapped to 4 `Dept`s.

[lib/permissions.ts](lib/permissions.ts) is the authority for two orthogonal concerns:

- **Capabilities** — `can(role, action)` via the `CAPS` table (e.g. only `mer` can `create`/`deleteRequest`; managers edit their dept's fields; staff can only upload files).
- **Visibility** — `filterForView(session, view, requests)`:
  - `'public'` view → everyone sees all requests (read-only table, no detail navigation).
  - `'my'` view → Merchandiser sees requests where `inCharge === identity`; a Manager sees all in-scope requests for their dept; Staff sees only requests assigned to them (`patternPic`/`smvPic`/`sampleAssignments`).

Scope is driven by `requestScope` (`['Pattern','SMV','Sample']`) plus the assigned/requested flags. When adding role-gated UI, check both `can(...)` and the visibility filter — they are separate gates.

### Status is derived, never stored

`computeStatus(r)` in [lib/utils.ts](lib/utils.ts) computes the 4-stage status (`Waiting Fabric/Trim` → `Waiting SMV` → `Waiting Pattern` → `Ready to Sew`) purely from ETA dates and the boolean flags. **"Today" is hardcoded** to `TODAY = new Date('2026-07-04')` for the demo — date comparisons (`etaReached`, `isOverdue`, `daysUntil`) all use this constant, not the real clock. Change `TODAY` to shift the entire demo timeline.

### Domain model

[lib/types.ts](lib/types.ts): `SampleRequest` is the flat record used in tables; `DetailedRequest` extends it with fields the detail page synthesizes on the fly (`enrichRequest` in [app/requests/[id]/page.tsx](app/requests/[id]/page.tsx) fabricates category/activity-log/color-matrix defaults for base records that lack them). Per-department fields on `SampleRequest`: `patternPic`/`smvPic` (assignees), `patternFiles`/`smvFiles`, finish dates, and `sampleAssignments` (per color-matrix-row maker assignment).

### Sewing Schedule module

[lib/workProgress/](lib/workProgress/) + [app/work-progress](app/work-progress/page.tsx) is a self-contained Gantt-style timeline (vis-timeline) of sample-making workers, with its own types, sample data, and localStorage. `BRAND_COLORS` in [lib/workProgress/types.ts](lib/workProgress/types.ts) keys off the brand names used in `SAMPLE_REQUESTS`.

### Pages & shared UI

Routes: `/` (public dashboard), `/my-requests`, `/new-request`, `/requests/[id]` (detail), `/work-progress`, `/login`. All authenticated pages wrap content in [components/Layout.tsx](components/Layout.tsx) (Sidebar + Header; redirects to `/login` when no session). antd is wired up through [components/AntdProvider.tsx](components/AntdProvider.tsx) (uses `@ant-design/v5-patch-for-react-19` for React 19 compat). Rich text uses TipTap ([components/RichTextEditor.tsx](components/RichTextEditor.tsx)); charts use chart.js / react-chartjs-2.

## Notes

- Comments and some UI strings are in Vietnamese — this is intentional; match the surrounding language when editing nearby.
- [README.md](README.md) currently contains an **unresolved git merge conflict** (`<<<<<<<` / `>>>>>>>` markers) and its stated port (3000) and Next version (14) are stale — the app runs on port 30000 with Next 16. Trust this file over the README.
- [support.js](support.js) is an unrelated standalone runtime shim for Claude `.dc` components and is not part of the Next.js app.
