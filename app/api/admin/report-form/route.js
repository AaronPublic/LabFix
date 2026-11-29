// PUT /api/admin/report-form: the Admin saves the "Report an Issue" form settings
// (field text, photo required, issue types, custom fields). Labs have their own routes.
import { NextResponse } from "next/server";
import { adminRequest } from "@/lib/admin-api";
import { AUDIT_ACTIONS } from "@/lib/constants";
import { getReportFormConfig, logAudit, saveReportFormConfig } from "@/lib/data";
import { describeFormChanges } from "@/lib/report-form";
import { validateReportFormConfig } from "@/lib/validation";

export async function PUT(request) {
  const { user, body, ip, error } = await adminRequest(request);
  if (error) return error;

  const { ok, errors, data } = validateReportFormConfig(body?.config);
  if (!ok) return NextResponse.json({ error: errors[0], errors }, { status: 400 });

  const before = await getReportFormConfig();

  // Fields and issue types are never removed, only hidden: anything the Admin
  // dropped from the list is kept as hidden, so old reports still make sense.
  const keepHidden = (oldList, newList) => [
    ...newList,
    ...oldList.filter((old) => !newList.some((item) => item.id === old.id)).map((old) => ({ ...old, active: false })),
  ];
  data.issueTypes = keepHidden(before.issueTypes, data.issueTypes);
  data.customFields = keepHidden(before.customFields, data.customFields);

  const changes = describeFormChanges(before, data);
  if (changes.length === 0) return NextResponse.json({ config: before, changed: false });

  const saved = await saveReportFormConfig(data, user);
  await logAudit({
    actor: user,
    action: AUDIT_ACTIONS.FORM_UPDATED,
    targetType: "form",
    targetId: "report_form",
    summary: `Changed the report form: ${changes.slice(0, 4).join(", ")}${changes.length > 4 ? ` and ${changes.length - 4} more` : ""}`,
    details: { changes },
    ip,
  });
  return NextResponse.json({ config: saved, changed: true });
}
