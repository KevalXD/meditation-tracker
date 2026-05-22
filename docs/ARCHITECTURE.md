# Architecture

## Stack

- Next.js 16 App Router
- Auth.js credentials auth
- Prisma + PostgreSQL
- Tailwind CSS 4
- Zod validation

## Core Modules

| Module | Responsibility |
| --- | --- |
| `app/dashboard` | Today, upcoming, missed, and completed medicines |
| `app/prescriptions` | Prescription creation and editing |
| `app/history` | Persisted medication dose history |
| `app/analytics` | Adherence and course summaries |
| `app/settings` | Reminder and accessibility preferences |
| `app/api` | Authenticated REST endpoints |
| `lib/services/medication.ts` | Dose generation, logging, adherence, and prescription mutations |

## Data Model

```mermaid
erDiagram
  User ||--o{ Prescription : owns
  User ||--o{ Medication : owns
  Prescription ||--o{ Medication : contains
  Medication ||--o{ MedicationSchedule : schedules
  MedicationSchedule ||--o{ MedicationLog : generates
  User ||--o{ MedicationLog : records
  Medication ||--o{ Reminder : has
```

Medication logs are persisted scheduled dose events and are the source of truth for adherence.
