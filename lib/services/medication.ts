import {
  addDays,
  eachDayOfInterval,
  endOfDay,
  format,
  isAfter,
  isBefore,
  startOfDay,
  subDays,
} from "date-fns";
import type {
  DoseStatus,
  Medication,
  MedicationLog,
  MedicationSchedule,
  MedicationStatus,
  PrescriptionStatus,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/db";

export const DOSE_GRACE_MINUTES = 30;

type MedicationWithSchedules = Medication & {
  schedules: MedicationSchedule[];
};

type MedicationLogWithDetails = MedicationLog & {
  medication: Medication & {
    prescription: { title: string } | null;
  };
  schedule: MedicationSchedule | null;
};

export type ScheduledDose = {
  id: string;
  medicationId: string;
  scheduleId: string | null;
  medicationName: string;
  dosage: string;
  instructions: string | null;
  scheduledFor: Date;
  timeOfDay: string | null;
  status: DoseStatus;
  logId: string;
  completedAt: Date | null;
  takenAt: Date | null;
  skippedAt: Date | null;
  prescriptionTitle: string | null;
};

type Tx = Prisma.TransactionClient;

type MedicationInput = {
  id?: string;
  name: string;
  dosage: string;
  instructions?: string;
  startDate?: Date;
  endDate?: Date;
  status?: MedicationStatus;
  times: string[];
  daysOfWeek: number[];
};

function dayKey(date: Date) {
  return format(startOfDay(date), "yyyy-MM-dd");
}

function parseTime(timeOfDay: string) {
  const [hours = "0", minutes = "0"] = timeOfDay.split(":");
  return {
    hours: Number(hours),
    minutes: Number(minutes),
  };
}

function scheduledDate(day: Date, timeOfDay: string) {
  const { hours, minutes } = parseTime(timeOfDay);
  const date = startOfDay(day);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

function isMedicationActiveOn(medication: Medication, day: Date) {
  const current = startOfDay(day);
  const start = startOfDay(medication.startDate);
  const end = medication.endDate ? startOfDay(medication.endDate) : null;

  return (
    medication.status === "ACTIVE" &&
    !isBefore(current, start) &&
    (!end || !isAfter(current, end))
  );
}

function isScheduledOn(schedule: MedicationSchedule, day: Date) {
  if (schedule.daysOfWeek.length === 0) return true;
  return schedule.daysOfWeek.includes(day.getDay());
}

function medicationGenerationWindow(medication: Medication, from: Date, to: Date) {
  const start = isAfter(startOfDay(medication.startDate), startOfDay(from))
    ? startOfDay(medication.startDate)
    : startOfDay(from);
  const endCap = medication.endDate ? startOfDay(medication.endDate) : startOfDay(to);
  const end = isBefore(endCap, startOfDay(to)) ? endCap : startOfDay(to);
  return { start, end };
}

function logToScheduledDose(log: MedicationLogWithDetails): ScheduledDose {
  return {
    id: log.id,
    medicationId: log.medicationId,
    scheduleId: log.scheduleId,
    medicationName: log.medication.name,
    dosage: log.medication.dosage,
    instructions: log.medication.instructions,
    scheduledFor: log.scheduledFor,
    timeOfDay: log.schedule?.timeOfDay ?? null,
    status: log.status,
    logId: log.id,
    completedAt: log.completedAt,
    takenAt: log.takenAt,
    skippedAt: log.skippedAt,
    prescriptionTitle: log.medication.prescription?.title ?? null,
  };
}

export function calculateAdherenceStreak(
  days: Array<{ date: string; total: number; taken: number }>,
  now = new Date(),
) {
  const byDate = new Map(days.map((day) => [day.date, day]));
  let currentStreak = 0;
  let longestStreak = 0;
  let running = 0;

  for (const day of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    const successful = day.total > 0 && day.taken === day.total;
    running = successful ? running + 1 : 0;
    longestStreak = Math.max(longestStreak, running);
  }

  let cursor = startOfDay(now);
  while (true) {
    const entry = byDate.get(dayKey(cursor));
    if (!entry || entry.total === 0 || entry.taken !== entry.total) break;
    currentStreak += 1;
    cursor = subDays(cursor, 1);
  }

  return { currentStreak, longestStreak };
}

export async function ensureMedicationDefaults(userId: string) {
  const preference = await prisma.userPreference.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });

  return { preference };
}

async function generateDoseEventsForMedication(
  tx: Tx,
  medication: MedicationWithSchedules,
  from: Date,
  to: Date,
) {
  if (medication.status !== "ACTIVE" || medication.schedules.length === 0) return;

  const { start, end } = medicationGenerationWindow(medication, from, to);
  if (isAfter(start, end)) return;

  const rows = eachDayOfInterval({ start, end }).flatMap((day) => {
    if (!isMedicationActiveOn(medication, day)) return [];

    return medication.schedules
      .filter((schedule) => isScheduledOn(schedule, day))
      .map((schedule) => ({
        userId: medication.userId,
        medicationId: medication.id,
        scheduleId: schedule.id,
        scheduledFor: scheduledDate(day, schedule.timeOfDay),
        status: "PENDING" as DoseStatus,
      }));
  });

  if (rows.length === 0) return;
  await tx.medicationLog.createMany({ data: rows, skipDuplicates: true });
}

export async function ensureScheduledDoses(
  userId: string,
  from: Date,
  to: Date,
  tx: Tx = prisma,
) {
  const medications = await tx.medication.findMany({
    where: {
      userId,
      status: "ACTIVE",
      startDate: { lte: endOfDay(to) },
      OR: [{ endDate: null }, { endDate: { gte: startOfDay(from) } }],
    },
    include: { schedules: true },
  });

  for (const medication of medications) {
    await generateDoseEventsForMedication(tx, medication, from, to);
  }
}

function graceCutoff(now: Date) {
  return new Date(now.getTime() - DOSE_GRACE_MINUTES * 60 * 1000);
}

export function isOverdueDose(
  dose: Pick<ScheduledDose, "status" | "scheduledFor">,
  now = new Date(),
) {
  return dose.status === "PENDING" && isBefore(dose.scheduledFor, now);
}

export async function markPastPendingDosesMissed(userId: string, now = new Date()) {
  await prisma.medicationLog.updateMany({
    where: {
      userId,
      status: "PENDING",
      scheduledFor: { lt: graceCutoff(now) },
    },
    data: {
      status: "MISSED",
      completedAt: now,
    },
  });
}

async function cancelFuturePendingDoses(medicationId: string, from = startOfDay(new Date())) {
  await prisma.medicationLog.deleteMany({
    where: {
      medicationId,
      status: "PENDING",
      scheduledFor: { gte: from },
    },
  });
}

async function getDoseLogs(userId: string, from: Date, to: Date) {
  await ensureScheduledDoses(userId, from, to);
  await markPastPendingDosesMissed(userId);

  const logs = await prisma.medicationLog.findMany({
    where: {
      userId,
      scheduledFor: { gte: startOfDay(from), lte: endOfDay(to) },
      medication: { status: { not: "ARCHIVED" } },
    },
    include: {
      medication: { include: { prescription: { select: { title: true } } } },
      schedule: true,
    },
    orderBy: { scheduledFor: "asc" },
  });

  return logs.map(logToScheduledDose);
}

export async function getMedicationAnalytics(userId: string, now = new Date()) {
  await ensureMedicationDefaults(userId);

  const todayStart = startOfDay(now);
  const weekStart = subDays(todayStart, 6);
  const monthStart = subDays(todayStart, 29);

  const [
    weekDoses,
    monthDoses,
    prescriptions,
    medications,
    activePrescriptions,
    completedCourses,
  ] = await Promise.all([
    getDoseLogs(userId, weekStart, todayStart),
    getDoseLogs(userId, monthStart, todayStart),
    prisma.prescription.findMany({
      where: { userId, status: { not: "ARCHIVED" } },
      include: { medications: true },
      orderBy: { startDate: "desc" },
    }),
    prisma.medication.findMany({
      where: { userId, status: { not: "ARCHIVED" } },
      include: { schedules: true, prescription: { select: { title: true } } },
      orderBy: [{ status: "asc" }, { name: "asc" }],
    }),
    prisma.prescription.count({ where: { userId, status: "ACTIVE" } }),
    prisma.medication.count({ where: { userId, status: "COMPLETED" } }),
  ]);

  const todayDoses = weekDoses.filter(
    (dose) => dayKey(dose.scheduledFor) === dayKey(todayStart),
  );
  const activeMedicationIds = new Set(
    medications.filter((item) => item.status === "ACTIVE").map((item) => item.id),
  );
  const todayActiveDoses = todayDoses.filter((dose) =>
    activeMedicationIds.has(dose.medicationId),
  );
  const completedWeekDoses = weekDoses.filter((dose) =>
    ["TAKEN", "SKIPPED", "MISSED"].includes(dose.status),
  );
  const takenWeekCount = weekDoses.filter((dose) => dose.status === "TAKEN").length;
  const missedWeekCount = weekDoses.filter((dose) => dose.status === "MISSED").length;
  const overallAdherence =
    completedWeekDoses.length === 0
      ? 100
      : Math.round((takenWeekCount / completedWeekDoses.length) * 100);

  const weeklyActivity = eachDayOfInterval({
    start: weekStart,
    end: todayStart,
  }).map((day) => {
    const key = dayKey(day);
    const doses = weekDoses.filter((dose) => dayKey(dose.scheduledFor) === key);
    const completed = doses.filter((dose) =>
      ["TAKEN", "SKIPPED", "MISSED"].includes(dose.status),
    );
    const taken = doses.filter((dose) => dose.status === "TAKEN").length;
    return {
      date: key,
      label: format(day, "EEE"),
      taken,
      total: doses.length,
      adherence:
        completed.length === 0 ? 100 : Math.round((taken / completed.length) * 100),
    };
  });

  const completedMonthDoses = monthDoses.filter((dose) =>
    ["TAKEN", "SKIPPED", "MISSED"].includes(dose.status),
  );
  const takenMonthCount = monthDoses.filter((dose) => dose.status === "TAKEN").length;

  return {
    prescriptions,
    medications,
    todayDoses: todayActiveDoses,
    overdueDoses: todayActiveDoses.filter((dose) => isOverdueDose(dose, now)),
    upcomingDoses: todayActiveDoses.filter(
      (dose) => dose.status === "PENDING" && !isOverdueDose(dose, now),
    ),
    missedDoses: todayActiveDoses.filter((dose) => dose.status === "MISSED"),
    pendingDoses: todayActiveDoses.filter((dose) => dose.status === "PENDING"),
    completedDoses: todayActiveDoses.filter((dose) =>
      ["TAKEN", "SKIPPED"].includes(dose.status),
    ),
    takenToday: todayActiveDoses.filter((dose) => dose.status === "TAKEN").length,
    totalToday: todayActiveDoses.length,
    missedWeekCount,
    overallAdherence,
    weeklyActivity,
    monthlyConsistency:
      completedMonthDoses.length === 0
        ? 100
        : Math.round((takenMonthCount / completedMonthDoses.length) * 100),
    streak: calculateAdherenceStreak(
      weeklyActivity.map((day) => ({
        date: day.date,
        total: day.total,
        taken: day.taken,
      })),
      now,
    ),
    activePrescriptions,
    completedCourses,
  };
}

export async function markDose(
  userId: string,
  data: {
    logId: string;
    status: "TAKEN" | "SKIPPED";
    notes?: string;
  },
  tx: Tx = prisma,
) {
  const existing = await tx.medicationLog.findFirst({
    where: {
      id: data.logId,
      userId,
      medication: { status: { not: "ARCHIVED" } },
    },
  });

  if (!existing) {
    throw new Error("Medication dose not found");
  }

  if (existing.status === "TAKEN" || existing.status === "SKIPPED") {
    return existing;
  }

  const completedAt = new Date();
  return tx.medicationLog.update({
    where: { id: existing.id },
    data: {
      status: data.status,
      completedAt,
      takenAt: data.status === "TAKEN" ? completedAt : null,
      skippedAt: data.status === "SKIPPED" ? completedAt : null,
      notes: data.notes,
    },
  });
}

async function createMedicationWithSchedules(
  tx: Tx,
  userId: string,
  prescriptionId: string,
  prescriptionDates: { startDate: Date; endDate?: Date },
  data: MedicationInput,
) {
  const medication = await tx.medication.create({
    data: {
      userId,
      prescriptionId,
      name: data.name,
      dosage: data.dosage,
      instructions: data.instructions,
      startDate: data.startDate ?? prescriptionDates.startDate,
      endDate: data.endDate ?? prescriptionDates.endDate,
      status: data.status ?? "ACTIVE",
    },
  });

  await tx.medicationSchedule.createMany({
    data: data.times.map((timeOfDay) => ({
      medicationId: medication.id,
      timeOfDay,
      daysOfWeek: data.daysOfWeek,
    })),
  });

  const schedules = await tx.medicationSchedule.findMany({
    where: { medicationId: medication.id },
  });

  await tx.reminder.createMany({
    data: schedules.map((schedule) => ({
      userId,
      medicationId: medication.id,
      scheduleId: schedule.id,
      minutesBefore: 0,
      message: `Time to take ${medication.name} ${medication.dosage}`,
    })),
  });

  await generateDoseEventsForMedication(
    tx,
    { ...medication, schedules },
    medication.startDate,
    medication.endDate ?? addDays(new Date(), 30),
  );

  return { medication, schedules };
}

export async function createPrescriptionWithMedications(
  userId: string,
  data: {
    title: string;
    doctorName?: string;
    issuedAt?: Date;
    startDate: Date;
    endDate?: Date;
    notes?: string;
    attachmentUrl?: string;
    attachmentName?: string;
    medications: MedicationInput[];
  },
) {
  return prisma.$transaction(async (tx) => {
    const prescription = await tx.prescription.create({
      data: {
        userId,
        title: data.title,
        doctorName: data.doctorName,
        issuedAt: data.issuedAt,
        startDate: data.startDate,
        endDate: data.endDate,
        notes: data.notes,
        attachmentUrl: data.attachmentUrl,
        attachmentName: data.attachmentName,
      },
    });

    const medications = [];
    for (const medicationInput of data.medications) {
      medications.push(
        await createMedicationWithSchedules(tx, userId, prescription.id, data, medicationInput),
      );
    }

    return { prescription, medications };
  });
}

export async function updatePrescriptionWithMedications(
  userId: string,
  prescriptionId: string,
  data: {
    title: string;
    doctorName?: string;
    issuedAt?: Date;
    startDate: Date;
    endDate?: Date;
    notes?: string;
    status?: PrescriptionStatus;
    attachmentUrl?: string;
    attachmentName?: string;
    medications: MedicationInput[];
  },
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.prescription.findFirst({
      where: { id: prescriptionId, userId },
      include: { medications: true },
    });
    if (!existing) throw new Error("Prescription not found");

    const prescription = await tx.prescription.update({
      where: { id: prescriptionId },
      data: {
        title: data.title,
        doctorName: data.doctorName,
        issuedAt: data.issuedAt,
        startDate: data.startDate,
        endDate: data.endDate,
        notes: data.notes,
        status: data.status ?? existing.status,
        attachmentUrl: data.attachmentUrl ?? existing.attachmentUrl,
        attachmentName: data.attachmentName ?? existing.attachmentName,
      },
    });

    const incomingIds = new Set(data.medications.map((item) => item.id).filter(Boolean));
    const removed = existing.medications.filter((item) => !incomingIds.has(item.id));
    for (const medication of removed) {
      await tx.medication.update({
        where: { id: medication.id },
        data: { status: "ARCHIVED" },
      });
      await cancelFuturePendingDoses(medication.id);
    }

    for (const medicationInput of data.medications) {
      if (!medicationInput.id) {
        await createMedicationWithSchedules(tx, userId, prescription.id, data, medicationInput);
        continue;
      }

      const medication = await tx.medication.findFirst({
        where: {
          id: medicationInput.id,
          userId,
          prescriptionId,
        },
      });
      if (!medication) continue;

      const nextStatus = medicationInput.status ?? medication.status;
      const updated = await tx.medication.update({
        where: { id: medication.id },
        data: {
          name: medicationInput.name,
          dosage: medicationInput.dosage,
          instructions: medicationInput.instructions,
          startDate: medicationInput.startDate ?? data.startDate,
          endDate: medicationInput.endDate ?? data.endDate,
          status: nextStatus,
        },
      });

      if (nextStatus !== "ACTIVE") {
        await cancelFuturePendingDoses(updated.id);
      }

      await tx.medicationLog.deleteMany({
        where: {
          medicationId: updated.id,
          status: "PENDING",
          scheduledFor: { gte: startOfDay(new Date()) },
        },
      });
      await tx.medicationSchedule.deleteMany({ where: { medicationId: updated.id } });
      await tx.medicationSchedule.createMany({
        data: medicationInput.times.map((timeOfDay) => ({
          medicationId: updated.id,
          timeOfDay,
          daysOfWeek: medicationInput.daysOfWeek,
        })),
      });
      const schedules = await tx.medicationSchedule.findMany({
        where: { medicationId: updated.id },
      });
      await tx.reminder.deleteMany({ where: { medicationId: updated.id } });
      await tx.reminder.createMany({
        data: schedules.map((schedule) => ({
          userId,
          medicationId: updated.id,
          scheduleId: schedule.id,
          minutesBefore: 0,
          message: `Time to take ${updated.name} ${updated.dosage}`,
        })),
      });
      await generateDoseEventsForMedication(
        tx,
        { ...updated, schedules },
        updated.startDate,
        updated.endDate ?? addDays(new Date(), 30),
      );
    }

    return { prescription };
  });
}

export async function getHistoryDoses(
  userId: string,
  from: Date,
  to: Date,
  query = "",
) {
  const doses = await getDoseLogs(userId, from, to);
  const normalized = query.trim().toLowerCase();
  if (!normalized) return doses.reverse();
  return doses
    .filter(
      (dose) =>
        dose.medicationName.toLowerCase().includes(normalized) ||
        (dose.prescriptionTitle?.toLowerCase().includes(normalized) ?? false),
    )
    .reverse();
}
