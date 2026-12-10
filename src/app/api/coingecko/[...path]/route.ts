import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const COINGECKO_API_URL = "https://api.coingecko.com/api/v3";

/* Built on first use, and only when Upstash is configured: constructing
   Redis.fromEnv() at module scope throws when the env vars are missing, which
   would take down the whole route (even /ping) instead of degrading. */
let ratelimit: Ratelimit | null | undefined;

function getRatelimit() {
  if (ratelimit !== undefined) return ratelimit;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) {
    if (process.env.NODE_ENV === "development") {
      console.warn(
        "Upstash is not configured; the market data proxy is running without rate limiting.",
      );
    }
    ratelimit = null;
    return ratelimit;
  }

  try {
    ratelimit = new Ratelimit({
      redis: new Redis({ url, token }),
      limiter: Ratelimit.slidingWindow(60, "1 m"),
      prefix: "rl:coingecko",
    });
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("Failed to initialise the rate limiter", error);
    }
    ratelimit = null;
  }

  return ratelimit;
}

async function isRateLimited(ip: string) {
  const limiter = getRatelimit();
  if (!limiter) return null;

  try {
    const { success, reset } = await limiter.limit(ip);
    return success ? null : reset;
  } catch (error) {
    /* Redis being unreachable must not break market data. Fail open. */
    if (process.env.NODE_ENV === "development") {
      console.error("Rate limiter request failed; allowing the request", error);
    }
    return null;
  }
}

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

const ALLOWED_COINGECKO_ROOTS = new Set([
  "coins",
  "search",
  "exchanges",
  "simple",
  "global",
  "ping",
  "status",
  "asset_platforms",
]);

export async function GET(request: Request, context: RouteContext) {
  const { path } = await context.params;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous";
  const limitedUntil = await isRateLimited(ip);

  if (limitedUntil !== null) {
    return Response.json(
      { error: "Too many requests. Please slow down." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.max(1, Math.ceil((limitedUntil - Date.now()) / 1000))),
        },
      },
    );
  }

  if (path.length === 0 || path.length > 12) {
    return Response.json({ error: "Invalid market data request." }, { status: 400 });
  }

  const root = path[0];
  const hasInvalidSegment = path.some(
    (segment) => !segment || segment.length > 80 || !/^[a-z0-9][a-z0-9_-]*$/i.test(segment),
  );

  if (!ALLOWED_COINGECKO_ROOTS.has(root) || hasInvalidSegment) {
    return Response.json({ error: "Invalid market data request." }, { status: 400 });
  }

  const incomingUrl = new URL(request.url);
  const upstreamUrl = `${COINGECKO_API_URL}/${path.map(encodeURIComponent).join("/")}${incomingUrl.search}`;
  const headers = new Headers({ Accept: "application/json" });
  const apiKey = process.env.COINGECKO_API_KEY?.trim();

  if (!apiKey) {
    if (process.env.NODE_ENV === "development") {
      console.error("Market data API key is not configured.");
    }
    return Response.json({ error: "Market data is currently unavailable. Please try again." }, { status: 500 });
  }

  headers.set("x-cg-demo-api-key", apiKey);

  try {
    const response = await fetch(upstreamUrl, { headers, next: { revalidate: 60 } });
    const body = await response.text();

    if (!response.ok) {
      if (process.env.NODE_ENV === "development") {
        console.error("Market data upstream request failed", response.status, body);
      }
      return Response.json(
        { error: "Unable to load market data. Please try again." },
        { status: response.status, headers: { "cache-control": "no-store" } },
      );
    }

    return new Response(body, {
      status: response.status,
      headers: {
        "content-type": response.headers.get("content-type") ?? "application/json",
        "cache-control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("Market data request failed", error);
    }
    return Response.json({ error: "Unable to load market data. Please try again." }, { status: 502 });
  }
}