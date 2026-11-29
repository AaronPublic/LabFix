// PATCH /api/admin/users/[id]: the Admin changes ONE thing about an account:
//   { role: "it_support" }        change the role
//   { active: false | true }      deactivate / reactivate
//   { password: "..." }           reset the password (logs the user out everywhere)
//
// Safety rules:
//   - an Admin can't change their own role or deactivate themselves
//   - the last active Admin can't be demoted or deactivated
// So the system is never left without an Admin.
import { NextResponse } from "next/server";
import { adminRequest, fieldErrors } from "@/lib/admin-api";
import { AUDIT_ACTIONS, ROLE_LABELS, ROLES } from "@/lib/constants";
import { countActiveAdmins, getUserById, logAudit, setUserPassword, updateUser } from "@/lib/data";
import { hashPassword } from "@/lib/password";
import { setSessionCookie } from "@/lib/session";
import { validateNewPassword, validateUserChange } from "@/lib/validation";

const forbidden = (message) => NextResponse.json({ error: message }, { status: 409 });

export async function PATCH(request, { params }) {
  const { user: admin, body, ip, error } = await adminRequest(request);
  if (error) return error;

  const { id } = await params;
  const target = await getUserById(id);
  if (!target) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  const isSelf = target.id === admin.id;
  const audit = (action, summary, details) =>
    logAudit({ actor: admin, action, targetType: "user", targetId: target.id, summary, details, ip });

  // ----- Reset password -----
  if (body?.password !== undefined) {
    const { ok, errors, data } = validateNewPassword(body, target);
    if (!ok) return fieldErrors(errors);

    // Sessions made before this moment stop working (kept to the millisecond:
    // users.password_changed_at is DATETIME(3)).
    const changedAt = new Date().toISOString();
    const updated = await setUserPassword(target.id, hashPassword(data.password), changedAt);
    // Resetting your OWN password would log you out too: give this browser a new session.
    if (isSelf) await setSessionCookie(updated);
    await audit(AUDIT_ACTIONS.USER_PASSWORD, `Reset the password of ${target.name}`, {});
    return NextResponse.json({ user: updated });
  }

  // ----- Change role / deactivate / reactivate -----
  const { ok, errors, data } = validateUserChange(body);
  if (!ok) return fieldErrors(errors);

  const losesAdmin =
    target.role === ROLES.ADMIN && target.active && ((data.role && data.role !== ROLES.ADMIN) || data.active === false);
  if (isSelf && (data.role !== undefined || data.active === false)) {
    return forbidden("You can't change your own role or deactivate your own account. Ask another Admin.");
  }
  if (losesAdmin && (await countActiveAdmins()) <= 1) {
    return forbidden("This is the only active Admin. Make another Admin first.");
  }

  const updated = await updateUser(target.id, data);

  if (data.role !== undefined && data.role !== target.role) {
    await audit(
      AUDIT_ACTIONS.USER_ROLE,
      `Changed ${target.name} from ${ROLE_LABELS[target.role]} to ${ROLE_LABELS[data.role]}`,
      { from: target.role, to: data.role }
    );
  }
  if (data.active !== undefined && data.active !== target.active) {
    await audit(
      data.active ? AUDIT_ACTIONS.USER_REACTIVATED : AUDIT_ACTIONS.USER_DEACTIVATED,
      `${data.active ? "Reactivated" : "Deactivated"} the account of ${target.name}`,
      {}
    );
  }
  return NextResponse.json({ user: updated });
}
