-- Reset the medication adherence domain into the meditation tracker domain.
-- This intentionally discards old patient, medication, dose, audit, and role data.

DROP TABLE IF EXISTS "DoseEvent" CASCADE;
DROP TABLE IF EXISTS "MedicationSchedule" CASCADE;
DROP TABLE IF EXISTS "Medication" CASCADE;
DROP TABLE IF EXISTS "CaregiverPatient" CASCADE;
DROP TABLE IF EXISTS "PatientProfile" CASCADE;
DROP TABLE IF EXISTS "AuditLog" CASCADE;

ALTER TABLE "User" DROP COLUMN IF EXISTS "role";

DROP TYPE IF EXISTS "DoseStatus";
DROP TYPE IF EXISTS "UserRole";

CREATE TABLE "MeditationSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3) NOT NULL,
    "durationSeconds" INTEGER NOT NULL,
    "presetName" TEXT,
    "moodBefore" TEXT,
    "moodAfter" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MeditationSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SessionGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyMinutes" INTEGER NOT NULL DEFAULT 10,
    "weeklySessions" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SessionGoal_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DailyStreak" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currentStreak" INTEGER NOT NULL DEFAULT 0,
    "longestStreak" INTEGER NOT NULL DEFAULT 0,
    "lastMeditatedOn" DATE,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyStreak_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SessionPreset" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "durationSeconds" INTEGER NOT NULL,
    "description" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SessionPreset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SessionGoal_userId_key" ON "SessionGoal"("userId");
CREATE UNIQUE INDEX "DailyStreak_userId_key" ON "DailyStreak"("userId");
CREATE INDEX "MeditationSession_userId_idx" ON "MeditationSession"("userId");
CREATE INDEX "MeditationSession_userId_startedAt_idx" ON "MeditationSession"("userId", "startedAt");
CREATE INDEX "SessionPreset_userId_idx" ON "SessionPreset"("userId");

ALTER TABLE "MeditationSession" ADD CONSTRAINT "MeditationSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SessionGoal" ADD CONSTRAINT "SessionGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DailyStreak" ADD CONSTRAINT "DailyStreak_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SessionPreset" ADD CONSTRAINT "SessionPreset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
