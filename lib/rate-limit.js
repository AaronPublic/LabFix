// Simple in-memory rate limits:
//   login:   5 attempts per 15 minutes per IP + email
//   sign-up: 5 new accounts per hour per IP
// Note: memory resets when the server restarts, and it only works for ONE
// server process. That is fine for a single EC2 instance.
import { LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS, REGISTER_MAX_ATTEMPTS, REGISTER_WINDOW_MS } from "./constants";

if (!globalThis.__labfixLoginAttempts) {
  globalThis.__labfixLoginAttempts = new Map();
}
const attempts = globalThis.__labfixLoginAttempts; // key -> { count, start, windowMs }

// Get the visitor's IP. Behind Nginx, the real IP is in X-Forwarded-For.
export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

// Remove old entries so the Map does not grow forever.
function cleanup(now) {
  for (const [key, entry] of attempts) {
    if (now - entry.start > entry.windowMs) attempts.delete(key);
  }
}

// Records one attempt. Returns true if this attempt is still allowed.
export function checkAttempt(key, max, windowMs) {
  const now = Date.now();
  cleanup(now);

  const entry = attempts.get(key);
  if (!entry) {
    attempts.set(key, { count: 1, start: now, windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}

export function checkLoginAttempt(key) {
  return checkAttempt(`login|${key}`, LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS);
}

// Called after a successful login.
export function clearLoginAttempts(key) {
  attempts.delete(`login|${key}`);
}

export function checkRegisterAttempt(ip) {
  return checkAttempt(`register|${ip}`, REGISTER_MAX_ATTEMPTS, REGISTER_WINDOW_MS);
}
