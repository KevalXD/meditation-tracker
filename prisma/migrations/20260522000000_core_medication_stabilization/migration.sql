ALTER TYPE "MedicationStatus" ADD VALUE IF NOT EXISTS 'ARCHIVED';

ALTER TABLE "MedicationLog"
  ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "MedicationLog_scheduleId_scheduledFor_key"
  ON "MedicationLog"("scheduleId", "scheduledFor");
