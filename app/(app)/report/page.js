import PageHeader from "@/components/PageHeader";
import ReportForm from "@/components/ReportForm";
import { ROLES } from "@/lib/constants";
import { getLabs, getReportFormConfig } from "@/lib/data";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Report an Issue · LabFix" };

export default async function ReportPage() {
  await requireRole(ROLES.REPORTER); // server-side role check
  const [labs, saved] = await Promise.all([getLabs(), getReportFormConfig()]);
  // Send only what is on the form: hidden issue types and removed fields stay on the server.
  const config = {
    ...saved,
    issueTypes: saved.issueTypes.filter((t) => t.active),
    customFields: saved.customFields.filter((f) => f.active),
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Report an Issue"
        subtitle="Tell us where the computer is and what is wrong."
      />
      <ReportForm labs={labs} config={config} />
    </div>
  );
}
