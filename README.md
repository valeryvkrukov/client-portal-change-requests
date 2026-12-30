# Client Portal for Change Requests & Approvals (MFE)

A full-stack client portal built with a Micro-Frontend (MFE) architecture that streamlines scope changes for software agencies and studios. Instead of scattered Slack messages and Word documents, studios and clients manage estimates, approvals, PDF sign-offs, and Stripe payments in one structured workflow.

## Key Features

- Role-Based Workflow (Studio & Client): Clients submit change requests with attachments; studio teams estimate hours with automatic cost calculation based on project rates.
- One-Click Approval & Numbering: Clients approve or decline estimates in one click. Approved items automatically receive sequential IDs (CR-01, CR-02, etc.).
- Automated PDF Generation: Instant downloadable PDF specification generated upon approval.
- Live Budget Tracking: Real-time project totals split by Approved, Done, and Invoiced statuses.
- Stripe Checkout Integration: Pay approved change requests directly by card or queue them for the next invoice.

## Security & Architecture Highlights

- Zero-Trust Price Calculation (the cost is calculated exclusively on the server; the client cannot alter the amount or the status)
- Hybrid Auth Ready (the RBAC pattern has been implemented on top of Supabase Auth with seamless role switching for reviewers)
- Strict Input & File Validation (Zod schemas for mutations + MIME type filtering and file size limits in Storage)

## Micro-Frontend Architecture

### This project is organized as a pnpm + Turborepo monorepo using vertical domain slicing (Next.js Multi-Zones):

- apps/shell — Host application handling authentication, layout, role switcher, and routing between micro-frontends.
- apps/mfe-requests — Domain MFE for project dashboards, change request submission, hour estimation, and client approval flows.
- apps/mfe-billing — Domain MFE for financial summaries, CR-XX PDF generation, and Stripe Checkout integration.
- packages/ui — Shared design system and UI primitives styled with Tailwind CSS.
- packages/db — Shared Supabase client, database types, and SQL migrations.

## Tech Stack

- Frontend: Next.js (App Router), React, TypeScript, Tailwind CSS
- Architecture: Micro-Frontends (Multi-Zones), pnpm Workspaces, Turborepo
- Backend & Auth: Supabase (PostgreSQL, Auth, Storage)
- Payments & Docs: Stripe Checkout, @react-pdf/renderer
- Deployment: Vercel

## Getting Started

### Install dependencies

```
pnpm install
```

### Set up environment variables

```
cp .env.example .env.local
```

### Run all micro-frontends in parallel

```
pnpm dev
```
