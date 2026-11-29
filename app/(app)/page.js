// Home ("/"): a different overview for each role. Sized to fit one screen;
// longer lists page with Previous / Next instead of scrolling.
//   Reporter   -> their open reports + which lab PCs are already reported
//   IT Support -> counts, the oldest pending reports, reports in progress, lab hot spots
//   Admin      -> the same, plus a users tile, and the audit log instead of "in progress"
import Link from "next/link";
import ActivityList from "@/components/ActivityList";
import EmptyState from "@/components/EmptyState";
import HomeSection from "@/components/HomeSection";
import IssueIcon from "@/components/IssueIcon";
import LabStatusBoard from "@/components/LabStatusBoard";
import PageHeader from "@/components/PageHeader";
import Paginated from "@/components/Paginated";
import RelativeTime from "@/components/RelativeTime";
import ReportButton from "@/components/ReportButton";
import StatGrid from "@/components/StatGrid";
import StatusBadge from "@/components/StatusBadge";
import StatusProgress from "@/components/StatusProgress";
import { ROLES, STATUSES } from "@/lib/constants";
import { getAuditLog, getLabSummary, getReportStats, getReports, getUserCounts } from "@/lib/data";
import { formatAge } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { buttonClass } from "@/lib/ui";

export const metadata = { title: "Home · LabFix" };

const firstName = (name = "") => name.split(" ")[0];

// Header icons for the Home cards.
const ICONS = {
  reports: <path d="M9 12h6M9 16h4M7 3h7l5 5v12a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z" />,
  waiting: <path d="M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />,
  activity: <path d="M3 12h4l3 8 4-16 3 8h4" />,
  progress: <path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.4-.6-.6-2.4 2.5-2.5z" />,
};
const statusLink = (status) => `/dashboard?status=${encodeURIComponent(status)}`;

export default async function HomePage({ searchParams }) {
  const user = await requireUser();
  // The first login after sign-up lands here with ?welcome=1.
  const { welcome } = await searchParams;
  if (user.role === ROLES.ADMIN) return <StaffHome user={user} admin />;
  if (user.role === ROLES.IT_SUPPORT) return <StaffHome user={user} />;
  return <ReporterHome user={user} welcome={welcome === "1"} />;
}

// ---------- Reporter ----------

async function ReporterHome({ user, welcome }) {
  const [reports, labs] = await Promise.all([getReports({ reporterId: user.id }), getLabSummary()]);
  const open = reports
    .filter((r) => r.status !== STATUSES.RESOLVED)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div>
      <PageHeader
        title={welcome && !reports.length ? `Welcome to LabFix, ${firstName(user.name)}` : `Hi, ${firstName(user.name)}`}
        subtitle={
          welcome && !reports.length
            ? "Your account is ready. Spotted a broken PC? Report your first issue."
            : open.length
            ? `You have ${open.length} open report${open.length === 1 ? "" : "s"}. Here is where each one stands.`
            : "None of your reports are open right now."
        }
        action={<ReportButton />}
      />

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-5">
        <div className="flex flex-col *:flex-1 lg:col-span-3">
          <HomeSection
            id="open-reports"
            title="Your open reports"
            subtitle="Latest update first"
            icon={ICONS.reports}
            link={reports.length ? { href: "/my-reports", label: "All my reports" } : null}
          >
            {open.length === 0 ? (
              <EmptyState
                bordered={false}
                title={reports.length ? "All your reports are resolved" : "No reports yet"}
                message="Found a broken computer? Report it and follow the fix here."
              />
            ) : (
              <Paginated pageSize={3} label="reports" className="flex-1 divide-y divide-slate-900/[0.06]">
                {open.map((r) => (
                  <OpenReportRow key={r.id} report={r} />
                ))}
              </Paginated>
            )}
          </HomeSection>
        </div>

        <div className="flex flex-col *:flex-1 lg:col-span-2">
          <LabStatusBoard labs={labs} />
        </div>
      </div>
    </div>
  );
}

function OpenReportRow({ report: r }) {
  const latest = r.history[r.history.length - 1];
  // Only show remarks written by IT Support, not the reporter's own "Report submitted".
  const itRemark = r.history.length > 1 && latest?.remarks ? latest.remarks : "";

  return (
    <li className="px-5 py-4">
      <div className="flex items-start gap-3">
        <IssueIcon issueType={r.issueType} status={r.status} />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-slate-900">{r.issueType}</p>
          <p className="text-sm text-slate-500">
            <span className="font-mono text-[13px]">{r.id}</span> · {r.labName} · <span className="whitespace-nowrap">{r.pcNumber}</span>
          </p>
        </div>
        <StatusBadge status={r.status} />
      </div>
      <div className="sm:pl-[52px]">
        {itRemark && (
          <p className="glass-inset mt-2.5 truncate rounded-lg px-3 py-1.5 text-sm text-slate-700">
            <span className="font-medium text-slate-900">IT Support:</span> {itRemark}
          </p>
        )}
        <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-6">
          <div className="w-full sm:max-w-xs">
            <StatusProgress status={r.status} />
          </div>
          <p className="shrink-0 pb-px text-xs text-slate-500">
            Updated <RelativeTime iso={r.updatedAt} />
          </p>
        </div>
      </div>
    </li>
  );
}

// ---------- IT Support and Admin ----------
// Both see the counts, the oldest waiting reports and the lab board.
// The middle card differs: IT Support sees the reports being worked on,
// the Admin sees the newest audit log entries (only the Admin sees the log).

async function StaffHome({ user, admin = false }) {
  const [stats, pending, labs, inProgress, audit, userCounts] = await Promise.all([
    getReportStats(),
    getReports({ status: STATUSES.PENDING }),
    getLabSummary(),
    admin ? [] : getReports({ status: STATUSES.IN_PROGRESS }),
    admin ? getAuditLog({ limit: 20 }) : null,
    admin ? getUserCounts() : null,
  ]);
  const oldestFirst = [...pending].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const staleFirst = [...inProgress].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));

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
          { label: "Resolved", value: stats.resolvedLast7Days, status: STATUSES.RESOLVED, note: "last 7 days", href: statusLink(STATUSES.RESOLVED) },
          ...(admin
            ? [
                {
                  label: "Active users",
                  value: userCounts.total,
                  tone: "users",
                  note: `${userCounts[ROLES.IT_SUPPORT] || 0} IT · ${userCounts[ROLES.ADMIN] || 0} admin`,
                  href: "/admin/users",
                  linkLabel: "Manage users",
                },
              ]
            : []),
        ]}
      />

      <div className="grid grid-cols-1 items-stretch gap-4 lg:min-h-[26rem] lg:grid-cols-3">
        <HomeSection id="oldest-waiting" title="Oldest waiting" subtitle="Pending, oldest first" icon={ICONS.waiting} count={oldestFirst.length}>
          {oldestFirst.length === 0 ? (
            <EmptyState bordered={false} title="Nothing pending" message="Every report has been picked up." />
          ) : (
            <Paginated pageSize={4} label="pending" className="flex-1 divide-y divide-slate-900/[0.06]">
              {oldestFirst.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/dashboard/reports/${r.id}`}
                    className="group flex items-center gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-white/60"
                  >
                    <IssueIcon issueType={r.issueType} status={r.status} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-slate-900 group-hover:text-brand-700">{r.issueType}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        <span className="font-mono">{r.id}</span> · {r.labName} · {r.pcNumber}
                      </p>
                    </div>
                    <p className="tabular shrink-0 text-right text-base font-bold text-crimson-700">
                      {formatAge(r.createdAt)}
                      <span className="block text-[11px] font-normal text-slate-500">waiting</span>
                    </p>
                  </Link>
                </li>
              ))}
            </Paginated>
          )}
        </HomeSection>

        {admin ? (
          <HomeSection
            id="recent-audit"
            title="Audit log"
            subtitle="Newest events"
            icon={ICONS.activity}
            link={{ href: "/admin/audit", label: "See all" }}
          >
            {audit.items.length === 0 ? <EmptyState bordered={false} title="Nothing logged yet" /> : <ActivityList items={audit.items} />}
          </HomeSection>
        ) : (
          <HomeSection id="in-progress" title="In progress" subtitle="Longest without an update first" icon={ICONS.progress} count={staleFirst.length}>
            {staleFirst.length === 0 ? (
              <EmptyState bordered={false} title="Nothing in progress" message="Pick up a pending report to get started." />
            ) : (
              <Paginated pageSize={4} label="in progress" className="flex-1 divide-y divide-slate-900/[0.06]">
                {staleFirst.map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/dashboard/reports/${r.id}`}
                      className="group flex items-center gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-white/60"
                    >
                      <IssueIcon issueType={r.issueType} status={r.status} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-slate-900 group-hover:text-brand-700">{r.issueType}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          <span className="font-mono">{r.id}</span> · {r.labName} · {r.pcNumber}
                        </p>
                      </div>
                      <p className="tabular shrink-0 text-right text-base font-bold text-gold-800">
                        {formatAge(r.updatedAt)}
                        <span className="block text-[11px] font-normal text-slate-500">since update</span>
                      </p>
                    </Link>
                  </li>
                ))}
              </Paginated>
            )}
          </HomeSection>
        )}

        <LabStatusBoard labs={labs} linkReports />
      </div>
    </div>
  );
}
