// POST /api/auth/register: create a Reporter account. The user is NOT logged in:
// they are sent to the login page to log in with their new details.
import { NextResponse } from "next/server";
import { createUser } from "@/lib/data";
import { hashPassword } from "@/lib/password";
import { checkRegisterAttempt, getClientIp } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/request";
import { validateRegistration } from "@/lib/validation";

const CONFLICT_ERRORS = {
  email: { email: "An account with this email already exists. Log in instead." },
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
    return NextResponse.json({ redirectTo: "/login?registered=1" }, { status: 201 });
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

  const { conflict } = await createUser({
    name: data.name,
    email: data.email,
    passwordHash: hashPassword(data.password),
  });
  if (conflict) {
    return NextResponse.json({ error: "Please fix the highlighted fields.", errors: CONFLICT_ERRORS[conflict] }, { status: 409 });
  }

  return NextResponse.json({ redirectTo: "/login?registered=1" }, { status: 201 });
}
