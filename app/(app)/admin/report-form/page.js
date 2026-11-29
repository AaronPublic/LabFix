// /admin/report-form: the Admin edits the "Report an Issue" form:
// field text, photo required, issue types, custom fields and the labs.
import ReportFormEditor from "@/components/admin/ReportFormEditor";
import PageHeader from "@/components/PageHeader";
import { ROLES } from "@/lib/constants";
import { getLabs, getReportFormConfig } from "@/lib/data";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Report form · LabFix" };

export default async function ReportFormPage() {
  await requireRole(ROLES.ADMIN);
  const [config, labs] = await Promise.all([getReportFormConfig(), getLabs({ includeHidden: true })]);

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Report form"
        subtitle="Change what reporters see on Report an Issue. Removed items are hidden, not deleted, so older reports keep their details."
      />
      <ReportFormEditor initialConfig={config} labs={labs} />
    </div>
  );
}
