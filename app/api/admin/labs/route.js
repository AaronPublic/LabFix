// POST /api/admin/labs: the Admin adds a computer lab. { name, building }
import { NextResponse } from "next/server";
import { adminRequest, fieldErrors } from "@/lib/admin-api";
import { AUDIT_ACTIONS } from "@/lib/constants";
import { createLab, getLabs, logAudit } from "@/lib/data";
import { validateLab } from "@/lib/validation";

// "Computer Lab 5" -> "computer-lab-5" (ids are short and never change).
function labId(name, taken) {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 16) || "lab";
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base.slice(0, 16)}-${n}`;
  return id;
}

export async function POST(request) {
  const { user, body, ip, error } = await adminRequest(request);
  if (error) return error;

  const { ok, errors, data } = validateLab(body);
  if (!ok) return fieldErrors(errors);

  const labs = await getLabs({ includeHidden: true });
  if (labs.some((l) => l.name.toLowerCase() === data.name.toLowerCase())) {
    return fieldErrors({ name: "A lab with this name already exists." }, 409);
  }

  const { lab, conflict } = await createLab({ id: labId(data.name, new Set(labs.map((l) => l.id))), ...data });
  if (conflict) return NextResponse.json({ error: "Please try again." }, { status: 409 });

  await logAudit({
    actor: user,
    action: AUDIT_ACTIONS.LAB_CREATED,
    targetType: "lab",
    targetId: lab.id,
    summary: `Added ${lab.name} (${lab.building})`,
    ip,
  });
  return NextResponse.json({ lab }, { status: 201 });
}
