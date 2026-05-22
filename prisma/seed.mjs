import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const demoUser = {
  email: "demo@medcare.local",
  password: "Medication123!",
  name: "Demo Patient",
};

function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dateDaysFromToday(days) {
  const date = startOfLocalDay(new Date());
  date.setDate(date.getDate() + days);
  return date;
}

function scheduledAt(daysFromToday, timeOfDay) {
  const date = dateDaysFromToday(daysFromToday);
  const [hours, minutes] = timeOfDay.split(":").map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

async function main() {
  const passwordHash = await bcrypt.hash(demoUser.password, 12);
  const user = await prisma.user.upsert({
    where: { email: demoUser.email },
    update: {
      name: demoUser.name,
      passwordHash,
    },
    create: {
      email: demoUser.email,
      name: demoUser.name,
      passwordHash,
    },
  });

  await prisma.userPreference.upsert({
    where: { userId: user.id },
    update: {
      timezone: "Asia/Calcutta",
      largeText: true,
      dailySummaryTime: "20:00",
      reminderLeadTime: 0,
    },
    create: {
      userId: user.id,
      timezone: "Asia/Calcutta",
      largeText: true,
      dailySummaryTime: "20:00",
      reminderLeadTime: 0,
    },
  });

  await prisma.medicationLog.deleteMany({ where: { userId: user.id } });
  await prisma.reminder.deleteMany({ where: { userId: user.id } });
  await prisma.medication.deleteMany({ where: { userId: user.id } });
  await prisma.prescription.deleteMany({ where: { userId: user.id } });

  const prescription = await prisma.prescription.create({
    data: {
      userId: user.id,
      title: "Blood pressure follow-up",
      doctorName: "Dr. Mehta",
      issuedAt: dateDaysFromToday(-6),
      startDate: dateDaysFromToday(-6),
      endDate: dateDaysFromToday(24),
      notes: "Take after food. Call clinic if dizziness continues.",
    },
  });

  const morningMedicine = await prisma.medication.create({
    data: {
      userId: user.id,
      prescriptionId: prescription.id,
      name: "Amlodipine",
      dosage: "5 mg tablet",
      instructions: "Take after breakfast with water.",
      startDate: dateDaysFromToday(-6),
      endDate: dateDaysFromToday(24),
    },
  });

  const eveningMedicine = await prisma.medication.create({
    data: {
      userId: user.id,
      prescriptionId: prescription.id,
      name: "Metformin",
      dosage: "500 mg tablet",
      instructions: "Take after dinner.",
      startDate: dateDaysFromToday(-6),
      endDate: dateDaysFromToday(24),
    },
  });

  const morningSchedule = await prisma.medicationSchedule.create({
    data: {
      medicationId: morningMedicine.id,
      timeOfDay: "08:00",
      daysOfWeek: [],
      label: "Morning",
    },
  });

  const eveningSchedule = await prisma.medicationSchedule.create({
    data: {
      medicationId: eveningMedicine.id,
      timeOfDay: "20:00",
      daysOfWeek: [],
      label: "Evening",
    },
  });

  await prisma.reminder.createMany({
    data: [
      {
        userId: user.id,
        medicationId: morningMedicine.id,
        scheduleId: morningSchedule.id,
        message: "Time to take Amlodipine 5 mg",
      },
      {
        userId: user.id,
        medicationId: eveningMedicine.id,
        scheduleId: eveningSchedule.id,
        message: "Time to take Metformin 500 mg",
      },
    ],
  });

  const logs = [
    { days: -5, schedule: morningSchedule, medicine: morningMedicine, status: "TAKEN" },
    { days: -5, schedule: eveningSchedule, medicine: eveningMedicine, status: "TAKEN" },
    { days: -4, schedule: morningSchedule, medicine: morningMedicine, status: "TAKEN" },
    { days: -4, schedule: eveningSchedule, medicine: eveningMedicine, status: "SKIPPED" },
    { days: -3, schedule: morningSchedule, medicine: morningMedicine, status: "TAKEN" },
    { days: -3, schedule: eveningSchedule, medicine: eveningMedicine, status: "TAKEN" },
    { days: -2, schedule: morningSchedule, medicine: morningMedicine, status: "TAKEN" },
    { days: -2, schedule: eveningSchedule, medicine: eveningMedicine, status: "TAKEN" },
    { days: -1, schedule: morningSchedule, medicine: morningMedicine, status: "TAKEN" },
    { days: -1, schedule: eveningSchedule, medicine: eveningMedicine, status: "TAKEN" },
  ];

  for (const log of logs) {
    const scheduledFor = scheduledAt(log.days, log.schedule.timeOfDay);
    await prisma.medicationLog.create({
      data: {
        userId: user.id,
        medicationId: log.medicine.id,
        scheduleId: log.schedule.id,
        scheduledFor,
        status: log.status,
        completedAt: scheduledFor,
        takenAt: log.status === "TAKEN" ? scheduledFor : null,
        skippedAt: log.status === "SKIPPED" ? scheduledFor : null,
      },
    });
  }

  console.log(`Seeded demo user: ${demoUser.email} / ${demoUser.password}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
