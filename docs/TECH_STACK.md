# Tech Stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 16 App Router, React 19, TypeScript |
| Styling | Tailwind CSS 4 with CSS design tokens |
| API | Next.js route handlers |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | Auth.js credentials provider |
| Validation | Zod |
| Tests | Vitest |
| Local DB | Docker Compose PostgreSQL |

## Notes

Prisma + PostgreSQL remains the preferred persistence layer for this MVP. Supabase can be used later as a hosted Postgres provider without changing the application data access pattern.
