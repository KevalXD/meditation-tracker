# MedCare Reminder

A simple medication adherence MVP built with Next.js App Router, React, TypeScript, Tailwind CSS, Auth.js, Prisma, and PostgreSQL.

## MVP Features

- Email/password authentication
- Prescription entry with optional image/PDF upload
- Medicine dosage, instructions, start/end dates, and daily schedules
- Today dashboard with pending, missed, taken, and upcoming medicines
- Taken/skipped dose tracking
- Weekly adherence, missed-dose count, and adherence streaks
- Prescription and medication history
- Reminder architecture for in-app, email, and push channels
- Elderly-friendly large text, clear contrast, and simple navigation

## Quick Start

### 1. Start PostgreSQL

```bash
docker compose up -d
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Set `AUTH_SECRET` to a random value:

```bash
openssl rand -base64 32
```

### 3. Install, Migrate, Run

```bash
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account, add a prescription, and mark doses taken from the dashboard.

Demo account after seeding:

- Email: `demo@medcare.local`
- Password: `Medication123!`

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Generate Prisma client and build Next.js |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest |
| `npm run db:migrate` | Run local Prisma migrations |

## Notes

This app helps organize reminders and adherence history. It does not replace medical advice from a doctor or pharmacist. Medication data is scoped to the signed-in user.
