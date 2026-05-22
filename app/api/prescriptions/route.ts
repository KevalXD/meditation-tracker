import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, withApiError } from "@/lib/api-response";
import { requireSession, isErrorResponse } from "@/lib/session";
import { createPrescriptionWithMedications } from "@/lib/services/medication";
import { createPrescriptionSchema } from "@/lib/validators/medication";

export const runtime = "nodejs";

function optionalString(value: FormDataEntryValue | null) {
  const text = typeof value === "string" ? value.trim() : "";
  return text || undefined;
}

async function savePrescriptionFile(file: File | null) {
  if (!file || file.size === 0) return {};
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Prescription file must be 5 MB or smaller");
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
  if (!allowedTypes.includes(file.type)) {
    throw new Error("Upload a JPG, PNG, WEBP, or PDF prescription");
  }

  const extension = path.extname(file.name).toLowerCase() || ".bin";
  const fileName = `${randomUUID()}${extension}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", "prescriptions");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, fileName), Buffer.from(await file.arrayBuffer()));

  return {
    attachmentUrl: `/uploads/prescriptions/${fileName}`,
    attachmentName: file.name,
  };
}

async function bodyFromRequest(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const upload = await savePrescriptionFile(form.get("prescriptionFile") as File | null);
    const times = String(form.get("times") ?? "")
      .split(",")
      .map((time) => time.trim())
      .filter(Boolean);
    const daysOfWeek = String(form.get("daysOfWeek") ?? "")
      .split(",")
      .map((day) => Number(day))
      .filter((day) => Number.isInteger(day));
    const medicationsJson = optionalString(form.get("medications"));
    const medications = medicationsJson
      ? JSON.parse(medicationsJson)
      : [
          {
            name: optionalString(form.get("medicineName")),
            dosage: optionalString(form.get("dosage")),
            instructions: optionalString(form.get("instructions")),
            times,
            daysOfWeek,
          },
        ];

    return {
      title: optionalString(form.get("title")),
      doctorName: optionalString(form.get("doctorName")),
      issuedAt: optionalString(form.get("issuedAt")),
      startDate: optionalString(form.get("startDate")),
      endDate: optionalString(form.get("endDate")),
      notes: optionalString(form.get("notes")),
      ...upload,
      medications,
    };
  }

  return request.json();
}

export async function GET() {
  return withApiError(async () => {
    const user = await requireSession();
    if (isErrorResponse(user)) return user;

    const prescriptions = await prisma.prescription.findMany({
      where: { userId: user.id },
      include: { medications: { include: { schedules: true } } },
      orderBy: { startDate: "desc" },
    });

    return jsonOk({ prescriptions });
  }, "Failed to load prescriptions");
}

export async function POST(request: Request) {
  return withApiError(async () => {
    const user = await requireSession();
    if (isErrorResponse(user)) return user;

    let body: unknown;
    try {
      body = await bodyFromRequest(request);
    } catch (error) {
      return jsonError(error instanceof Error ? error.message : "Invalid request body", 400);
    }

    const parsed = createPrescriptionSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Validation failed", 400, parsed.error.flatten());
    }

    const data = parsed.data;
    const result = await createPrescriptionWithMedications(user.id, {
      title: data.title,
      doctorName: data.doctorName,
      issuedAt: data.issuedAt ? new Date(`${data.issuedAt}T00:00:00`) : undefined,
      startDate: new Date(`${data.startDate}T00:00:00`),
      endDate: data.endDate ? new Date(`${data.endDate}T00:00:00`) : undefined,
      notes: data.notes,
      attachmentUrl: data.attachmentUrl,
      attachmentName: data.attachmentName,
      medications: data.medications.map((medication) => ({
        ...medication,
        startDate: medication.startDate
          ? new Date(`${medication.startDate}T00:00:00`)
          : undefined,
        endDate: medication.endDate
          ? new Date(`${medication.endDate}T00:00:00`)
          : undefined,
      })),
    });

    return jsonOk(result, 201);
  }, "Failed to save prescription");
}
