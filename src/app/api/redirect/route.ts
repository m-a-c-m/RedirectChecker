import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, createRateLimiter } from "@/lib/rateLimit";
import { isBlockedHostname, safeFetch } from "@/lib/ssrfGuard";
import { decodeLocation, isRedirectStatus, resolveLocation } from "@/lib/redirectHop";

const MAX_REQUESTS = 10;
const WINDOW_MS = 60_000;
const MAX_HOPS = 10;

const checkRateLimit = createRateLimiter(MAX_REQUESTS, WINDOW_MS);

const BLOCKED = /^https?:\/\/(localhost(?=$|[.:/])|(?:127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.0\.0\.0)(?=[\d.]*(?:$|[:/])))/i;

// Only public http(s) URLs. Internal addresses are refused here and again inside safeFetch.
function isPublicHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !BLOCKED.test(value) && !isBlockedHostname(url.hostname);
  } catch {
    return false;
  }
}

const schema = z.object({
  url: z.string().max(2000).refine(isPublicHttpUrl, "Invalid URL"),
});

interface RedirectHop {
  url: string;
  status: number;
  statusText: string;
  ms: number;
  location?: string;
}

interface RedirectResult {
  inputUrl: string;
  finalUrl: string;
  hops: number;
  chain: RedirectHop[];
  isHttps: boolean;
  loop: boolean;
  error?: "unreachable" | "blocked" | "invalid-location" | "too-many";
}

export async function GET(req: NextRequest) {
  if (!checkRateLimit(clientIp(req.headers))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const parsed = schema.safeParse({ url: req.nextUrl.searchParams.get("url") ?? "" });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  const inputUrl = new URL(parsed.data.url).href;
  let current = inputUrl;
  const chain: RedirectHop[] = [];
  const seen = new Set<string>();
  let redirects = 0;
  let loop = false;
  let error: RedirectResult["error"];

  for (let i = 0; ; i++) {
    if (i === MAX_HOPS) {
      error = "too-many";
      break;
    }
    seen.add(current);
    const start = Date.now();
    let res: Response;
    try {
      // maxRedirects 0: each hop is read by hand so every status and Location is recorded.
      const hop = await safeFetch(
        current,
        {
          method: "GET",
          headers: { "User-Agent": "miguelacm.es/redirect-checker" },
          signal: AbortSignal.timeout(8_000),
        },
        0
      );
      if (!hop.ok) {
        chain.push({ url: current, status: 0, statusText: hop.unresolved ? hop.reason : `Blocked: ${hop.reason}`, ms: 0 });
        error = hop.unresolved ? "unreachable" : "blocked";
        break;
      }
      res = hop.res;
    } catch {
      chain.push({ url: current, status: 0, statusText: "Unreachable", ms: Date.now() - start });
      error = "unreachable";
      break;
    }

    const ms = Date.now() - start;
    const rawLocation = res.headers.get("location");
    // The body is not needed; release the connection.
    void res.body?.cancel().catch(() => {});

    chain.push({
      url: current,
      status: res.status,
      statusText: res.statusText,
      ms,
      location: rawLocation ? decodeLocation(rawLocation) : undefined,
    });

    if (!(isRedirectStatus(res.status) && rawLocation)) break;
    const next = resolveLocation(rawLocation, current);
    if (!next) {
      error = "invalid-location";
      break;
    }
    current = next;
    redirects++;
    if (seen.has(current)) {
      loop = true;
      break;
    }
  }

  const finalUrl = loop ? current : chain[chain.length - 1].url;

  return NextResponse.json({
    inputUrl,
    finalUrl,
    hops: redirects,
    chain,
    isHttps: !error && !loop && /^https:\/\//i.test(finalUrl),
    loop,
    error,
  } satisfies RedirectResult);
}
