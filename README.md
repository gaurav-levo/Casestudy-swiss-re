# Claims Workbench — ABC Insurance Case Study

Modern claims adjudication UI: 20k+ record grid, RBAC, large-document workspace, and document operations.

## Prerequisites

- **Node.js** 18.18 or later (20+ recommended). Check with `node -v`.
- **npm** 9+ (bundled with Node).

No database or API keys are required — the app uses an in-memory mock backend.

## Install

1. Unzip the project (or clone the repo) and open a terminal in the project folder.
2. Install dependencies:

```bash
npm install
```

This reads `package-lock.json` and creates `node_modules/`. First install may take a minute.

## Run (development)

Start the dev server with hot reload:

```bash
npm run dev
```

Open [http://localhost:3000/claims](http://localhost:3000/claims).

Use the **Dev role switcher** (bottom-right) to test RBAC as viewer, adjuster, supervisor, or admin.

To use a different port:

```bash
npm run dev -- -p 3001
```

## Build (production)

Create an optimized production build:

```bash
npm run build
```

Start the production server (must run `build` first):

```bash
npm run start
```

Then open [http://localhost:3000/claims](http://localhost:3000/claims).

## Verify & lint

```bash
npm run typecheck    # TypeScript — no emit
npm run lint         # ESLint
```

## Repo structure

```
src/
├── app/
│   ├── api/                    # Mock BFF (RBAC-enforced)
│   ├── claims/                 # Grid + workspace routes + error.tsx
│   ├── error.tsx               # Root error boundary
│   └── global-error.tsx
├── components/
│   ├── auth/                   # PermissionGate, RoleSwitcher
│   ├── claims/                 # ClaimsPageClient, ClaimsGrid, ClaimWorkspaceClient
│   ├── document/               # LargePdfViewer, DocumentListSidebar, JobProgressPanel, …
│   ├── errors/                 # ErrorFallback
│   ├── layout/                 # AppShell, Sidebar, UserProfile, NetworkStatusBanner
│   └── ui/                     # Card, Button, Select, Pagination, Toast, …
├── hooks/                      # React Query hooks + useClaimsGridUrlState
├── lib/
│   ├── api/                    # client, errors, requestContext
│   ├── auth/                   # RBAC matrix
│   ├── mock/                   # In-memory dataStore
│   └── prefetch/               # claimWorkspace prefetch helper
├── providers/                  # QueryClient, Toast, Network banner
├── stores/                     # Auth + toast (Zustand)
└── types/                      # Shared TypeScript types
```

## Scripts

```bash
npm run dev          # Dev server → http://localhost:3000/claims
npm run build        # Production build
npm run typecheck    # TypeScript
npm run lint         # ESLint
```
