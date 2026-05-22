import { z } from "zod";

export const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:mm time");

const medicationInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(120),
  dosage: z.string().min(1).max(80),
  instructions: z.string().max(1000).optional(),
  startDate: z.string().date().optional(),
  endDate: z.string().date().optional(),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"]).optional(),
  times: z.array(timeSchema).min(1).max(8),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7).default([]),
});

const prescriptionBaseSchema = z
  .object({
    title: z.string().min(1).max(120),
    doctorName: z.string().max(120).optional(),
    issuedAt: z.string().date().optional(),
    startDate: z.string().date(),
    endDate: z.string().date().optional(),
    notes: z.string().max(2000).optional(),
    attachmentUrl: z.string().max(500).optional(),
    attachmentName: z.string().max(200).optional(),
    medications: z.array(medicationInputSchema).min(1).max(20),
  })
  .refine(
    (data) =>
      !data.endDate ||
      new Date(`${data.endDate}T00:00:00`) >=
        new Date(`${data.startDate}T00:00:00`),
    {
      message: "End date must be on or after start date",
      path: ["endDate"],
    },
  );

export const createPrescriptionSchema = prescriptionBaseSchema;

export const updatePrescriptionSchema = prescriptionBaseSchema.and(
  z.object({
    status: z.enum(["ACTIVE", "COMPLETED", "ARCHIVED"]).optional(),
  }),
);

export const markDoseSchema = z.object({
  logId: z.string().min(1),
  status: z.enum(["TAKEN", "SKIPPED"]),
  notes: z.string().max(500).optional(),
});

export const updatePreferenceSchema = z.object({
  timezone: z.string().min(1).max(80),
  largeText: z.boolean(),
  dailySummaryTime: timeSchema,
  reminderLeadTime: z.number().int().min(0).max(240),
});
