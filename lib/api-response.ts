import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    { error: message, ...(details !== undefined ? { details } : {}) },
    { status },
  );
}

export function jsonServerError(error: unknown, fallback = "Request failed") {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return jsonError("A record with those details already exists", 409);
  }

  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError ||
    (error instanceof Prisma.PrismaClientKnownRequestError &&
      ["P1000", "P1001", "P1002", "P1003"].includes(error.code))
  ) {
    return jsonError("Database is temporarily unavailable", 503);
  }

  if (process.env.NODE_ENV !== "production") {
    console.error(error);
  }

  return jsonError(fallback, 500);
}

export async function withApiError(
  operation: () => Promise<Response>,
  fallback?: string,
) {
  try {
    return await operation();
  } catch (error) {
    return jsonServerError(error, fallback);
  }
}
