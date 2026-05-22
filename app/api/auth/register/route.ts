import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, withApiError } from "@/lib/api-response";
import { registerSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  return withApiError(async () => {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON body", 400);
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Validation failed", 400, parsed.error.flatten());
    }

    const { email, password, name } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return jsonError("Email already registered", 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { email, passwordHash, name },
      select: { id: true, email: true, name: true, createdAt: true },
    });

    return jsonOk(user, 201);
  }, "Registration failed");
}
