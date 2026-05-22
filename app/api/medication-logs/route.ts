import { jsonError, jsonOk, withApiError } from "@/lib/api-response";
import { isErrorResponse, requireSession } from "@/lib/session";
import { markDose } from "@/lib/services/medication";
import { markDoseSchema } from "@/lib/validators/medication";

export async function POST(request: Request) {
  return withApiError(async () => {
    const user = await requireSession();
    if (isErrorResponse(user)) return user;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON body", 400);
    }

    const parsed = markDoseSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Validation failed", 400, parsed.error.flatten());
    }

    const log = await markDose(user.id, {
      logId: parsed.data.logId,
      status: parsed.data.status,
      notes: parsed.data.notes,
    });

    return jsonOk({ log });
  }, "Failed to update dose");
}
