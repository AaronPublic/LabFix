// POST /api/auth/login: checks the email and password, then sets the session cookie.
// Every attempt (good or bad) is written to the audit log. Passwords never are.
import { NextResponse } from "next/server";
import { AUDIT_ACTIONS, ROLE_HOME } from "@/lib/constants";
import { findUserByEmail, logAudit } from "@/lib/data";
import { DUMMY_HASH, verifyPassword } from "@/lib/password";
import { checkLoginAttempt, clearLoginAttempts, getClientIp } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";
import { setSessionCookie } from "@/lib/session";
import { validateLogin } from "@/lib/validation";

// Always the same message, so attackers cannot tell which emails exist.
const GENERIC_ERROR = "Invalid email or password";

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { ok, data } = validateLogin(body);
  if (!ok) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }

  // Rate limit per IP + email.
  const ip = getClientIp(request);
  const limitKey = `${ip}|${data.email}`;
  if (!checkLoginAttempt(limitKey)) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again in 15 minutes." },
      { status: 429 }
    );
  }

  const user = await findUserByEmail(data.email);
  // Check a dummy hash for unknown emails so both cases take similar time.
  const passwordOk = verifyPassword(data.password, user ? user.passwordHash : DUMMY_HASH);

  // A deactivated account gets the same message as a wrong password.
  if (!user || !passwordOk || !user.active) {
    await logAudit({
      actor: user && passwordOk ? user : null,
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      targetType: "user",
      targetId: user?.id ?? null,
      summary: user && passwordOk ? `Deactivated account tried to log in: ${data.email}` : `Failed login for ${data.email}`,
      details: { email: data.email, reason: !user ? "unknown email" : !passwordOk ? "wrong password" : "deactivated" },
      ip,
    });
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }

  clearLoginAttempts(limitKey);
  await setSessionCookie(user);
  await logAudit({ actor: user, action: AUDIT_ACTIONS.LOGIN, targetType: "user", targetId: user.id, summary: `${user.name} logged in`, ip });
  return NextResponse.json({ redirectTo: ROLE_HOME[user.role] });
}
