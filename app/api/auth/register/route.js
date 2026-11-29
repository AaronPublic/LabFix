// POST /api/auth/register: create a Reporter account, then log in.
import { NextResponse } from "next/server";
import { createUser } from "@/lib/data";
import { hashPassword } from "@/lib/password";
import { checkRegisterAttempt, getClientIp } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";
import { setSessionCookie } from "@/lib/session";
import { validateRegistration } from "@/lib/validation";

const CONFLICT_ERRORS = {
  email: { email: "An account with this email already exists. Log in instead." },
  schoolId: { schoolId: "This ID is already registered. Ask IT Support if this is a mistake." },
};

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

  // Honeypot: a hidden field people never see. Bots fill in every field,
  // so pretend it worked and create nothing.
  if (typeof body?.website === "string" && body.website !== "") {
    return NextResponse.json({ redirectTo: "/login" });
  }

  if (!checkRegisterAttempt(getClientIp(request))) {
    return NextResponse.json(
      { error: "Too many sign-ups from this network. Please try again in an hour." },
      { status: 429 }
    );
  }

  // Note: body.role is never read. Every new account is a Reporter.
  const { ok, errors, data } = validateRegistration(body);
  if (!ok) {
    return NextResponse.json({ error: "Please fix the highlighted fields.", errors }, { status: 400 });
  }

  const { user, conflict } = await createUser({
    name: data.name,
    email: data.email,
    schoolId: data.schoolId,
    passwordHash: hashPassword(data.password),
  });
  if (conflict) {
    return NextResponse.json({ error: "Please fix the highlighted fields.", errors: CONFLICT_ERRORS[conflict] }, { status: 409 });
  }

  await setSessionCookie(user);
  return NextResponse.json({ redirectTo: "/?welcome=1" }, { status: 201 });
}
