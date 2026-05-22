import { prisma } from "@/lib/db";
import { jsonError, jsonOk, withApiError } from "@/lib/api-response";
import { isErrorResponse, requireSession } from "@/lib/session";
import { ensureMedicationDefaults } from "@/lib/services/medication";
import { updatePreferenceSchema } from "@/lib/validators/medication";

export async function GET() {
  return withApiError(async () => {
    const user = await requireSession();
    if (isErrorResponse(user)) return user;

    const { preference } = await ensureMedicationDefaults(user.id);
    return jsonOk({ preference });
  }, "Failed to load preferences");
}

export async function PATCH(request: Request) {
  return withApiError(async () => {
    const user = await requireSession();
    if (isErrorResponse(user)) return user;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON body", 400);
    }

    const parsed = updatePreferenceSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Validation failed", 400, parsed.error.flatten());
    }

    const preference = await prisma.userPreference.upsert({
      where: { userId: user.id },
      update: parsed.data,
      create: { userId: user.id, ...parsed.data },
    });

    return jsonOk({ preference });
  }, "Failed to save preferences");
}
