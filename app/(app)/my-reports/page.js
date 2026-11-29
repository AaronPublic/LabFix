import EmptyState from "@/components/EmptyState";
import IssueIcon from "@/components/IssueIcon";
import PageHeader from "@/components/PageHeader";
import Paginated from "@/components/Paginated";
import RelativeTime from "@/components/RelativeTime";
import ReportButton from "@/components/ReportButton";
import StatusBadge from "@/components/StatusBadge";
import StatusProgress from "@/components/StatusProgress";
import { ROLES } from "@/lib/constants";
import { getReports } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { requireRole } from "@/lib/session";
import { cardClass } from "@/lib/ui";

export const metadata = { title: "My Reports · LabFix" };

export default async function MyReportsPage() {
  const user = await requireRole(ROLES.REPORTER);
  // Only this user's reports. The filter is done on the server.
  const reports = await getReports({ reporterId: user.id });

  return (
    <div>
      <PageHeader
        title="My Reports"
        subtitle="Track the status of the issues you reported."
        action={reports.length > 0 && <ReportButton />}
      />

      {reports.length === 0 ? (
        <EmptyState
          title="No reports yet"
          message="When you report a broken computer, it will appear here so you can follow its status."
          action={<ReportButton />}
        />
      ) : (
        <Paginated pageSize={6} label="reports" className="grid gap-3 md:grid-cols-2 lg:grid-cols-3" controlsClassName="glass mt-3 rounded-2xl">
          {reports.map((r) => {
            const latest = r.history[r.history.length - 1];
            // Show the latest IT Support remark (not the reporter's own "Report submitted").
            const itRemark = r.history.length > 1 && latest?.remarks ? latest.remarks : "";
            return (
              <li key={r.id} className={`group flex flex-col p-5 transition-shadow duration-200 hover:shadow-lg hover:shadow-slate-900/5 ${cardClass}`}>
                <div className="flex items-start gap-3">
                  <IssueIcon issueType={r.issueType} status={r.status} size="lg" />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base leading-snug font-semibold text-slate-900">{r.issueType}</h2>
                    <p className="text-sm text-slate-500">
                      <span className="font-mono text-[13px]">{r.id}</span> · {r.labName} · <span className="whitespace-nowrap">{r.pcNumber}</span>
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-700">{r.description}</p>
                {itRemark && (
                  <p className="glass-inset mt-2.5 truncate rounded-lg px-3 py-2 text-sm text-slate-700">
                    <span className="font-medium text-slate-900">IT Support:</span> {itRemark}
                  </p>
                )}
                <div className="mt-auto pt-3.5">
                  <StatusProgress status={r.status} />
                  <p className="mt-3 flex items-center justify-between gap-2 border-t border-slate-900/[0.06] pt-2.5 text-xs text-slate-500">
                    <StatusBadge status={r.status} />
                    <span title={`Reported ${formatDate(r.createdAt)}`}>
                      Updated <RelativeTime iso={r.updatedAt} />
                    </span>
                  </p>
                </div>
              </li>
            );
          })}
        </Paginated>
      )}
    </div>
  );
}
