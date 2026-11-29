// PATCH /api/admin/labs/[id]: the Admin renames, hides/shows or reorders a lab.
// { name?, building?, active?, sortOrder? }
// Labs are hidden, never deleted: old reports still point at them.
import { NextResponse } from "next/server";
import { adminRequest, fieldErrors } from "@/lib/admin-api";
import { AUDIT_ACTIONS } from "@/lib/constants";
import { getLabById, getLabs, logAudit, updateLab } from "@/lib/data";
import { validateLab } from "@/lib/validation";

export async function PATCH(request, { params }) {
  const { user, body, ip, error } = await adminRequest(request);
  if (error) return error;

  const { id } = await params;
  const lab = await getLabById(id);
  if (!lab) return NextResponse.json({ error: "Lab not found." }, { status: 404 });

  const { ok, errors, data } = validateLab(body, { partial: true });
  if (!ok) return fieldErrors(errors);

  const labs = await getLabs({ includeHidden: true });
  if (data.name && labs.some((l) => l.id !== id && l.name.toLowerCase() === data.name.toLowerCase())) {
    return fieldErrors({ name: "A lab with this name already exists." }, 409);
  }
  if (data.active === false && lab.active && labs.filter((l) => l.active).length <= 1) {
    return NextResponse.json({ error: "Keep at least one lab on the form." }, { status: 409 });
  }

  const updated = await updateLab(id, data);

  // Only write to the audit log for changes people care about (not reordering).
  const changes = [];
  if (data.name !== undefined && data.name !== lab.name) changes.push(`renamed from "${lab.name}"`);
  if (data.building !== undefined && data.building !== lab.building) changes.push(`building is now "${data.building}"`);
  if (data.active !== undefined && data.active !== lab.active) changes.push(data.active ? "shown on the form again" : "hidden from the form");
  if (changes.length) {
    await logAudit({
      actor: user,
      action: AUDIT_ACTIONS.LAB_UPDATED,
      targetType: "lab",
      targetId: id,
      summary: `${updated.name}: ${changes.join(", ")}`,
      details: { before: lab, after: updated },
      ip,
    });
  }
  return NextResponse.json({ lab: updated });
}
