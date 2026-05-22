export async function readApiError(
  response: Response,
  fallback = "Something went wrong",
) {
  try {
    const data = (await response.json()) as { error?: unknown };
    return typeof data.error === "string" ? data.error : fallback;
  } catch {
    return fallback;
  }
}
