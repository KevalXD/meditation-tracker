# API

Base URL: `/api`

Auth: session cookie from Auth.js.

## Auth

### `POST /api/auth/register`

Creates an account with `email`, `password`, and `name`.

## Prescriptions

### `GET /api/prescriptions`

Returns the signed-in user's prescriptions with medicines and schedules.

### `POST /api/prescriptions`

Creates one prescription with one or more medicines. Supports multipart upload via `prescriptionFile`.

Each medicine includes:

- `name`
- `dosage`
- `instructions`
- `startDate`
- `endDate`
- `times`
- `daysOfWeek`

### `GET /api/prescriptions/:prescriptionId`

Returns one prescription owned by the signed-in user.

### `PATCH /api/prescriptions/:prescriptionId`

Updates prescription details, medicine details, timings, duration, and prescription status.

## Medication Logs

### `POST /api/medication-logs`

Marks one persisted dose event as `TAKEN` or `SKIPPED`.

```json
{
  "logId": "clx...",
  "status": "TAKEN",
  "notes": "After breakfast"
}
```

One scheduled dose maps to one `MedicationLog` row.

## Preferences

### `GET /api/preferences`

Returns reminder and accessibility preferences.

### `PATCH /api/preferences`

Updates timezone, large-text preference, daily summary time, and reminder lead time.
