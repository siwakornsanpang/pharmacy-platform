import type { NextRequest } from "next/server";
import { getServerConfig } from "@/lib/config/server";

import { conferenceCookie, isConferenceCookie } from "@/lib/server/conference-cookies";

const allowed: Record<string, RegExp> = {
  "v1 GET": /^(?:public\/(?:attendee-categories|events(?:\/[\w-]+(?:\/(?:thumbnail-image|cover-image|sessions|ticket-offerings|documents\/[\w-]+\/file))?)?)|me(?:\/events(?:\/[\w-]+\/ticket-offerings)?)?|orders\/[\w-]+)$/,
  "v1 POST": /^(?:auth\/(?:attendees\/(?:logout|otp\/(?:request|verify))|pharmacy\/exchange)|orders(?:\/[\w-]+\/(?:cancellations|payment-attempts(?:\/[\w-]+\/mock-confirmations)?))?)$/,
  "v1 PUT": /^me\/checkout-profile$/,
  "v2 GET": /^(?:me\/events\/[\w-]+\/registration|orders\/(?!preview$)[\w-]+)$/,
  "v2 POST": /^(?:me\/(?:category-applications|invitations\/claim)|orders(?:\/(?:preview|[\w-]+\/(?:messages|payment-attempts(?:\/[\w-]+\/mock-confirmations)?)))?)$/,
};

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const versioned = path[0] === "v2" || path[0] === "v1";
  const version = versioned ? path[0] : "v1";
  const joined = path.slice(versioned ? 1 : 0).join("/");
  if (
    request.headers.has("authorization") ||
    request.headers.has("proxy-authorization") ||
    /pharmacy_staff|__Host-pharmacy_staff/i.test(request.headers.get("cookie") ?? "")
  ) {
    return Response.json({ status: 400, code: "INVALID_REQUEST", title: "Resource not found" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  if (path.some((part) => !/^[\w-]+$/.test(part)) || !allowed[version + " " + request.method]?.test(joined)) {
    return Response.json({ status: 404, code: "RESOURCE_NOT_FOUND", title: "Resource not found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const config = getServerConfig();
  if (request.method !== "GET" && request.headers.get("origin") !== config.appOrigin) {
    return Response.json({ status: 403, code: "ORIGIN_DENIED", title: "Origin denied" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const target = new URL(`${config.conferenceApiUrl}/api/${version}/${joined}`);
  target.search = request.nextUrl.search;
  const headers = new Headers();
  for (const name of ["accept", "content-type", "cookie", "origin", "x-csrf-token", "idempotency-key", "x-request-id"]) {
    const value = name === "cookie" ? conferenceCookie(request.headers.get(name)) : request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();
    const response = await fetch(target, {
      method: request.method, headers, body, redirect: "manual", cache: "no-store", signal: controller.signal,
    });
    const responseHeaders = new Headers({ "Cache-Control": "private, no-store" });
    for (const name of ["content-type", "content-disposition", "etag", "x-request-id", "retry-after"]) {
      const value = response.headers.get(name); if (value) responseHeaders.set(name, value);
    }
    const cookies = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
    for (const cookie of cookies.filter(isConferenceCookie)) responseHeaders.append("set-cookie", cookie);
    return new Response(response.body, { status: response.status, headers: responseHeaders });
  } catch {
    return Response.json({ status: 503, code: "CONFERENCE_UNAVAILABLE", title: "Conference temporarily unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  } finally {
    clearTimeout(timer);
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
