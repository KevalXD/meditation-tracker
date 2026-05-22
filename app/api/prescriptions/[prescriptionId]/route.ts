import { prisma } from "@/lib/db";
import { jsonError, jsonOk, withApiError } from "@/lib/api-response";
import { requireSession, isErrorResponse } from "@/lib/session";
import { updatePrescriptionWithMedications } from "@/lib/services/medication";
import { updatePrescriptionSchema } from "@/lib/validators/medication";

type Params = { params: Promise<{ prescriptionId: string }> };

function toDate(value?: string) {
  return value ? new Date(`${value}T00:00:00`) : undefined;
}

export async function GET(_request: Request, { params }: Params) {
  return withApiError(async () => {
    const user = await requireSession();
    if (isErrorResponse(user)) return user;

    const { prescriptionId } = await params;
    const prescription = await prisma.prescription.findFirst({
      where: { id: prescriptionId, userId: user.id },
      include: {
        medications: {
          where: { status: { not: "ARCHIVED" } },
          include: { schedules: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!prescription) return jsonError("Prescription not found", 404);
    return jsonOk({ prescription });
  }, "Failed to load prescription");
}

export async function PATCH(request: Request, { params }: Params) {
  return withApiError(async () => {
    const user = await requireSession();
    if (isErrorResponse(user)) return user;

    const { prescriptionId } = await params;
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON body", 400);
    }

    const parsed = updatePrescriptionSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Validation failed", 400, parsed.error.flatten());
    }

    const data = parsed.data;
    const result = await updatePrescriptionWithMedications(user.id, prescriptionId, {
      title: data.title,
      doctorName: data.doctorName,
      issuedAt: toDate(data.issuedAt),
      startDate: new Date(`${data.startDate}T00:00:00`),
      endDate: toDate(data.endDate),
      notes: data.notes,
      status: data.status,
      medications: data.medications.map((medication) => ({
        ...medication,
        startDate: toDate(medication.startDate),
        endDate: toDate(medication.endDate),
      })),
    });

    return jsonOk(result);
  }, "Failed to update prescription");
}
