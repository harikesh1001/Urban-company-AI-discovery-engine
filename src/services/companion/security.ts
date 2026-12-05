import { NextRequest, NextResponse } from "next/server";

export const MAX_COMPANION_JSON_BYTES = 32 * 1024; // 32 KB strict cap

/**
 * Verifies same-origin for cookie-authenticated mutating requests (CSRF protection).
 * Requests carrying an explicit `x-companion-session` header or matching Origin/Referer
 * host are permitted; cross-origin browser form/fetch mutations are blocked with 403.
 */
export function verifySameOriginMutation(req: NextRequest): NextResponse | null {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return null;
  }

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const host = req.headers.get("host");

  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (host && originHost !== host) {
        return NextResponse.json(
          { error: "Cross-origin mutation rejected" },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid Origin header" },
        { status: 403 }
      );
    }
  } else if (referer) {
    try {
      const refererHost = new URL(referer).host;
      if (host && refererHost !== host) {
        return NextResponse.json(
          { error: "Cross-origin referer rejected" },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid Referer header" },
        { status: 403 }
      );
    }
  }

  return null;
}

/**
 * Safely parses JSON request bodies with strict byte-size limits.
 */
export async function parseSafeJsonBody(
  req: NextRequest,
  maxBytes: number = MAX_COMPANION_JSON_BYTES
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse }
> {
  const contentLength = req.headers.get("content-length");
  if (contentLength) {
    const declared = Number(contentLength);
    if (!Number.isNaN(declared) && declared > maxBytes) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: `Payload exceeds maximum allowed size (${maxBytes} bytes)` },
          { status: 413 }
        ),
      };
    }
  }

  let rawText = "";
  try {
    rawText = await req.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unable to read request body" },
        { status: 400 }
      ),
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Payload exceeds maximum allowed size (${maxBytes} bytes)` },
        { status: 413 }
      ),
    };
  }

  try {
    const parsed = JSON.parse(rawText);
    return { ok: true, data: parsed };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Malformed JSON body" },
        { status: 400 }
      ),
    };
  }
}

/**
 * Validates optional reference URLs to allow only http:// or https:// protocols.
 */
export function isSafeHttpUrl(value: string | undefined): boolean {
  if (!value || !value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

// Sliding-window in-memory rate limiter for AI endpoint protection
const rateLimitBuckets = new Map<string, number[]>();

export function checkSlidingWindowRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  nowMs: number = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  const cutoff = nowMs - windowMs;
  const existing = (rateLimitBuckets.get(key) ?? []).filter((ts) => ts > cutoff);

  if (existing.length >= maxRequests) {
    const oldest = existing[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - nowMs) / 1000)
    );
    rateLimitBuckets.set(key, existing);
    return { allowed: false, retryAfterSeconds };
  }

  existing.push(nowMs);
  rateLimitBuckets.set(key, existing);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimiterForTests(): void {
  rateLimitBuckets.clear();
}
