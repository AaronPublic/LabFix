// POST /api/admin/users: the Admin creates an account with any role.
import { NextResponse } from "next/server";
import { fieldErrors, adminRequest } from "@/lib/admin-api";
import { AUDIT_ACTIONS, ROLE_LABELS } from "@/lib/constants";
import { adminCreateUser, logAudit } from "@/lib/data";
import { hashPassword } from "@/lib/password";
import { validateAdminUser } from "@/lib/validation";

export async function POST(request) {
  const { user: admin, body, ip, error } = await adminRequest(request);
  if (error) return error;

  const { ok, errors, data } = validateAdminUser(body);
  if (!ok) return fieldErrors(errors);

  const { user, conflict } = await adminCreateUser({
    name: data.name,
    email: data.email,
    role: data.role,
    passwordHash: hashPassword(data.password),
  });
  if (conflict) return fieldErrors({ email: "An account with this email already exists." }, 409);

  await logAudit({
    actor: admin,
    action: AUDIT_ACTIONS.USER_CREATED,
    targetType: "user",
    targetId: user.id,
    summary: `Created ${ROLE_LABELS[user.role]} account for ${user.name} (${user.email})`,
    details: { role: user.role, email: user.email },
    ip,
  });
  return NextResponse.json({ user }, { status: 201 });
}
