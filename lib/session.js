// =============================================================
// lib/session.js: login sessions using a SIGNED cookie.
//
// The cookie holds: id, name, role, iat (issued at), exp (expiry time).
// It is signed with HMAC-SHA256 using SESSION_SECRET, so if anyone
// changes the cookie (for example, edits role to "it_support"),
// the signature will not match and the cookie is rejected.
// Note: the cookie is signed, not encrypted. Never put secrets in it.
//
// The cookie alone is not trusted for WHO the user is now: every request
// also loads the user from the database, so when an Admin deactivates
// someone, changes their role or resets their password, it takes effect
// on that user's very next request (not when the cookie expires).
// =============================================================
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { cache } from "react";
import { ROLE_HOME, SESSION_COOKIE, SESSION_MAX_AGE } from "./constants";
import { getUserById } from "./data";

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET is missing or too short. Set it in .env.local (see .env.example).");
  }
  return secret;
}

function sign(payload) {
  return crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

// Build the cookie value: "<base64url JSON>.<signature>"
export function createSessionToken(user) {
  const now = Date.now();
  const data = {
    id: user.id,
    name: user.name,
    role: user.role,
    iat: now,
    exp: now + SESSION_MAX_AGE * 1000,
  };
  const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

// Check the signature and expiry. Returns the session data, or null.
export function verifySessionToken(token) {
  if (typeof token !== "string" || !token.includes(".")) return null;

  const [payload, signature] = token.split(".");
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature || "");

  // Compare signatures in constant time.
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    // Older cookies have no iat: work it out from the expiry time.
    const iat = typeof data.iat === "number" ? data.iat : data.exp - SESSION_MAX_AGE * 1000;
    return { id: data.id, name: data.name, role: data.role, iat };
  } catch {
    return null;
  }
}

// Cookie settings. `secure` is controlled by COOKIE_SECURE because the first
// EC2 deployment uses plain HTTP (secure cookies only work over HTTPS).
function cookieOptions() {
  return {
    httpOnly: true, // JavaScript in the browser cannot read it
    sameSite: "lax", // not sent on cross-site POST requests (helps against CSRF)
    path: "/",
    maxAge: SESSION_MAX_AGE,
    secure: process.env.COOKIE_SECURE === "true",
  };
}

export async function setSessionCookie(user) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, createSessionToken(user), cookieOptions());
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
}

// Returns { id, name, email, role } for the logged-in user, or null.
// The name and role come from the DATABASE, not the cookie.
// cache(): pages, layouts and guards in one request share one lookup.
export const getSession = cache(async function getSession() {
  const cookieStore = await cookies();
  const token = verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!token) return null;

  const user = await getUserById(token.id);
  if (!user || !user.active) return null; // deleted or deactivated
  // Password was reset after this cookie was made: log out everywhere.
  if (user.passwordChangedAt && token.iat < Date.parse(user.passwordChangedAt)) return null;

  return { id: user.id, name: user.name, email: user.email, role: user.role };
});

// role can be one role or a list of roles.
const hasRole = (user, role) => (Array.isArray(role) ? role.includes(user.role) : user.role === role);

// ---------- Guards for PAGES (server components) ----------

// Any logged-in user. Sends logged-out visitors to /login.
export async function requireUser() {
  const user = await getSession();
  if (!user) redirect("/login");
  return user;
}

// A specific role (or one of a list). Users with another role go to their own home page.
export async function requireRole(role) {
  const user = await requireUser();
  if (!hasRole(user, role)) redirect(ROLE_HOME[user.role] || "/login");
  return user;
}

// ---------- Guard for API ROUTES ----------

// Returns { user } if allowed, or { error: <401/403 response> } if not.
export async function requireApiRole(role) {
  const user = await getSession();
  if (!user) {
    return { error: NextResponse.json({ error: "Please log in first." }, { status: 401 }) };
  }
  if (!hasRole(user, role)) {
    return { error: NextResponse.json({ error: "You do not have permission to do this." }, { status: 403 }) };
  }
  return { user };
}
