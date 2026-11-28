/** The JSON object in the body, or null if it is too large or not an object. */
export async function readJson(
  request: Request,
  maxLength: number
): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get('content-length') ?? 0) > maxLength) return null;
  const text = await request.text();
  if (text.length > maxLength) return null;
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}
