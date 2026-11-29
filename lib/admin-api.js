// Shared start for every /api/admin/* route:
//   1. only a logged-in Admin (401 / 403 otherwise)
//   2. only requests from our own site (CSRF)
//   3. a JSON body
// Returns { user, body, ip } or { error: <response> }.
import { NextResponse } from "next/server";
import { ROLES } from "./constants";
import { getClientIp } from "./rate-limit";
import { isSameOrigin } from "./request";
import { requireApiRole } from "./session";

export async function adminRequest(request) {
  const { user, error } = await requireApiRole(ROLES.ADMIN);
  if (error) return { error };

  if (!isSameOrigin(request)) {
    return { error: NextResponse.json({ error: "Invalid request." }, { status: 403 }) };
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return { error: NextResponse.json({ error: "Invalid request." }, { status: 400 }) };
  }
  return { user, body, ip: getClientIp(request) };
}

export const fieldErrors = (fields, status = 400, error = "Please fix the highlighted fields.") =>
  NextResponse.json({ error, fields }, { status });
