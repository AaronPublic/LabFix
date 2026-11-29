// Home ("/"): a different overview for each role.
//   Reporter   -> their open reports + which lab PCs are already reported
//   IT Support -> counts, the oldest pending reports, lab hot spots, recent activity
import Link from "next/link";
import ActivityList from "@/components/ActivityList";
import EmptyState from "@/components/EmptyState";
import HomeSection from "@/components/HomeSection";
import LabStatusBoard from "@/components/LabStatusBoard";
import PageHeader from "@/components/PageHeader";
import RelativeTime from "@/components/RelativeTime";
import ReportButton from "@/components/ReportButton";
import StatGrid from "@/components/StatGrid";
import StatusBadge from "@/components/StatusBadge";
import StatusProgress from "@/components/StatusProgress";
import { ROLES, STATUSES } from "@/lib/constants";
import { getLabSummary, getRecentActivity, getReportStats, getReports } from "@/lib/data";
import { formatAge } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { buttonClass } from "@/lib/ui";

export const metadata = { title: "Home · LabFix" };

const firstName = (name = "") => name.split(" ")[0];
const statusLink = (status) => `/dashboard?status=${encodeURIComponent(status)}`;

export default async function HomePage() {
  const user = await requireUser();
  return user.role === ROLES.IT_SUPPORT ? <SupportHome user={user} /> : <ReporterHome user={user} />;
}

// ---------- Reporter ----------

async function ReporterHome({ user }) {
  const [reports, labs] = await Promise.all([getReports({ reporterId: user.id }), getLabSummary()]);
  const open = reports
    .filter((r) => r.status !== STATUSES.RESOLVED)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div>
      <PageHeader
        title={`Hi, ${firstName(user.name)}`}
        subtitle={
          open.length
            ? `You have ${open.length} open report${open.length === 1 ? "" : "s"}. Here is where each one stands.`
            : "None of your reports are open right now."
        }
        action={<ReportButton />}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <HomeSection
            id="open-reports"
            title="Your open reports"
            subtitle="Latest update first"
            link={reports.length ? { href: "/my-reports", label: "All my reports" } : null}
          >
            {open.length === 0 ? (
              <EmptyState
                bordered={false}
                title={reports.length ? "All your reports are resolved" : "No reports yet"}
                message="Found a broken computer? Report it and follow the fix here."
              />
            ) : (
              <ul className="divide-y divide-slate-900/[0.06]">
                {open.slice(0, 3).map((r) => (
                  <OpenReportRow key={r.id} report={r} />
                ))}
              </ul>
            )}
          </HomeSection>
        </div>

        <LabStatusBoard labs={labs} />
      </div>
    </div>
  );
}

function OpenReportRow({ report: r }) {
  const latest = r.history[r.history.length - 1];
  // Only show remarks written by IT Support, not the reporter's own "Report submitted".
  const itRemark = r.history.length > 1 && latest?.remarks ? latest.remarks : "";

  return (
    <li className="px-4 py-4 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-slate-900">{r.issueType}</p>
          <p className="mt-0.5 text-sm text-slate-500">
            <span className="font-mono text-[13px]">{r.id}</span> · {r.labName} · <span className="whitespace-nowrap">{r.pcNumber}</span>
          </p>
        </div>
        <StatusBadge status={r.status} />
      </div>
      {itRemark && (
        <p className="glass-inset mt-3 rounded-lg px-3 py-2 text-sm text-slate-700">
          <span className="font-medium text-slate-900">IT Support:</span> {itRemark}
        </p>
      )}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-6">
        <div className="w-full sm:max-w-xs">
          <StatusProgress status={r.status} />
        </div>
        <p className="shrink-0 pb-px text-xs text-slate-500">
          Updated <RelativeTime iso={r.updatedAt} />
        </p>
      </div>
    </li>
  );
}

// ---------- IT Support ----------

async function SupportHome({ user }) {
  const [stats, pending, labs, activity] = await Promise.all([
    getReportStats(),
    getReports({ status: STATUSES.PENDING }),
    getLabSummary(),
    getRecentActivity(6),
  ]);
  const oldestFirst = [...pending].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <div>
      <PageHeader
        title={`Hi, ${firstName(user.name)}`}
        subtitle={
          stats.pending
            ? `${stats.pending} report${stats.pending === 1 ? " is" : "s are"} waiting for action.`
            : "No reports are waiting for action."
        }
        action={
          <Link href="/dashboard" className={buttonClass("primary")}>
            Open dashboard
          </Link>
        }
      />

      <StatGrid
        items={[
          { label: "Pending", value: stats.pending, status: STATUSES.PENDING, href: statusLink(STATUSES.PENDING) },
          { label: "In Progress", value: stats.inProgress, status: STATUSES.IN_PROGRESS, href: statusLink(STATUSES.IN_PROGRESS) },
          { label: "Resolved", value: stats.resolvedLast7Days, status: STATUSES.RESOLVED, note: "Last 7 days", href: statusLink(STATUSES.RESOLVED) },
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <HomeSection
            id="oldest-waiting"
            title="Oldest waiting"
            subtitle="Pending reports, oldest first"
            link={pending.length > 5 ? { href: statusLink(STATUSES.PENDING), label: `All ${pending.length}` } : null}
          >
            {oldestFirst.length === 0 ? (
              <EmptyState bordered={false} title="Nothing pending" message="Every report has been picked up." />
            ) : (
              <ul className="divide-y divide-slate-900/[0.06]">
                {oldestFirst.slice(0, 5).map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/dashboard/reports/${r.id}`}
                      className="group flex items-center justify-between gap-4 px-4 py-3.5 transition-colors duration-150 hover:bg-white/60 sm:px-5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900 group-hover:text-brand-700">{r.issueType}</p>
                        <p className="mt-0.5 text-sm text-slate-500">
                          <span className="font-mono text-[13px]">{r.id}</span> · {r.labName} · <span className="whitespace-nowrap">{r.pcNumber}</span>
                        </p>
                      </div>
                      <p className="shrink-0 text-right">
                        <span className="tabular block text-sm font-semibold text-crimson-700">{formatAge(r.createdAt)}</span>
                        <span className="block text-xs text-slate-500">waiting</span>
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </HomeSection>

          <HomeSection id="recent-activity" title="Recent activity">
            {activity.length === 0 ? (
              <EmptyState bordered={false} title="No activity yet" />
            ) : (
              <ActivityList items={activity} />
            )}
          </HomeSection>
        </div>

        <LabStatusBoard labs={labs} linkReports />
      </div>
    </div>
  );
}
