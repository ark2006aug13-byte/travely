import { NextResponse } from "next/server"

/**
 * Safely parse a JSON request body.
 * Returns a discriminated result so callers can respond with 400
 * instead of letting SyntaxError fall through to a generic 500.
 */
export async function readJson(
  req: Request
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    return { ok: true, data: await req.json() }
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      ),
    }
  }
}
