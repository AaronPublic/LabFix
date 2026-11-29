import Link from "next/link";
import { notFound } from "next/navigation";
import PhotoPlaceholder from "@/components/PhotoPlaceholder";
import RelativeTime from "@/components/RelativeTime";
import StatusBadge from "@/components/StatusBadge";
import StatusProgress from "@/components/StatusProgress";
import StatusUpdateForm from "@/components/StatusUpdateForm";
import Timeline from "@/components/Timeline";
import { STAFF_ROLES } from "@/lib/constants";
import { getReportById } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { requireRole } from "@/lib/session";
import { getPhotoUrl } from "@/lib/storage";
import { cardClass, eyebrowClass } from "@/lib/ui";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `${id} · LabFix` };
}

function Detail({ label, children, wide = false }) {
  return (
    <div className={wide ? "col-span-2 sm:col-span-3" : ""}>
      <dt className={eyebrowClass}>{label}</dt>
      <dd className="mt-1 text-[15px] text-slate-900">{children}</dd>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <section className={cardClass}>
      <h2 className="border-b border-slate-900/[0.06] px-5 py-2.5 font-semibold text-slate-900">{title}</h2>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

export default async function ReportDetailsPage({ params }) {
  // Check the role BEFORE loading the report.
  await requireRole(STAFF_ROLES);

  const { id } = await params; // params is async in Next.js 16
  const report = await getReportById(id);
  if (!report) notFound();

  const photoUrl = await getPhotoUrl(report.photoKey);

  return (
    <div>
      <header className="mb-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="mb-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <Link href="/dashboard" className="font-medium text-slate-600 hover:text-slate-900 hover:underline">
              Dashboard
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-[13px] text-slate-900" aria-current="page">
              {report.id}
            </span>
            <StatusBadge status={report.status} />
          </nav>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[26px] sm:leading-8">{report.issueType}</h1>
          <p className="mt-1 text-[15px] text-slate-600">
            {report.labName} · <span className="font-mono text-sm">{report.pcNumber}</span> · reported{" "}
            <RelativeTime iso={report.createdAt} />
          </p>
        </div>
        <div className="w-full sm:w-72">
          <StatusProgress status={report.status} />
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        {/* Left: details + photo */}
        <div className="space-y-4 lg:col-span-2">
          <Card title="Details">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
              <Detail label="Description" wide>
                <span className="whitespace-pre-line">{report.description}</span>
              </Detail>
              <Detail label="Lab">{report.labName}</Detail>
              <Detail label="PC number">
                <span className="font-mono text-sm">{report.pcNumber}</span>
              </Detail>
              <Detail label="Reported by">{report.reporterName}</Detail>
              <Detail label="Date reported">{formatDateTime(report.createdAt)}</Detail>
              <Detail label="Last updated">{formatDateTime(report.updatedAt)}</Detail>
            </dl>
          </Card>

          {/* Answers to the custom fields the Admin added to the form (saved with their label at the time). */}
          {report.customAnswers?.length > 0 && (
            <Card title="Additional details">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                {report.customAnswers.map((answer) => (
                  <Detail key={answer.fieldId} label={answer.label} wide={answer.type === "textarea"}>
                    <span className="break-words whitespace-pre-line">{answer.value}</span>
                  </Detail>
                ))}
              </dl>
            </Card>
          )}

          <Card title="Photo">
            <PhotoPlaceholder photoUrl={photoUrl} photoKey={report.photoKey} />
          </Card>
        </div>

        {/* Right: status form + timeline */}
        <div className="space-y-4">
          <Card title="Update status">
            <StatusUpdateForm reportId={report.id} currentStatus={report.status} />
          </Card>

          <Card title="Activity">
            <Timeline history={report.history} />
          </Card>
        </div>
      </div>
    </div>
  );
}
