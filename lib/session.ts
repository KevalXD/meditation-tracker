import { auth } from "@/auth";
import { jsonError } from "@/lib/api-response";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
};

export async function requireSession(): Promise<
  SessionUser | Response
> {
  const session = await auth();
  if (!session?.user?.id) {
    return jsonError("Unauthorized", 401);
  }

  return {
    id: session.user.id,
    email: session.user.email ?? "",
    name: session.user.name ?? "",
  };
}

export function isErrorResponse(value: unknown): value is Response {
  return value instanceof Response;
}
