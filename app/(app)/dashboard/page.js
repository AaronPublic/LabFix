import EmptyState from "@/components/EmptyState";
import Filters from "@/components/Filters";
import PageHeader from "@/components/PageHeader";
import PagerControls from "@/components/PagerControls";
import ReportsTable from "@/components/ReportsTable";
import StatGrid from "@/components/StatGrid";
import { STAFF_ROLES, STATUSES, STATUS_LIST } from "@/lib/constants";
import { getLabs, getReportStats, getReports } from "@/lib/data";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Dashboard · LabFix" };

const PAGE_SIZE = 5;

export default async function DashboardPage({ searchParams }) {
  await requireRole(STAFF_ROLES); // server-side role check

  const params = await searchParams; // searchParams is async in Next.js 16
  const labs = await getLabs({ includeHidden: true }); // hidden labs too: their old reports are still here

  // Only accept filter values we know about. Ignore anything else.
  const lab = labs.some((l) => l.id === params.lab) ? params.lab : "";
  const status = STATUS_LIST.includes(params.status) ? params.status : "";

  const [stats, labReports] = await Promise.all([getReportStats(), getReports({ labId: lab || undefined })]);
  const reports = status ? labReports.filter((r) => r.status === status) : labReports;

  // Tab counts follow the chosen lab, so "Pending 2" means 2 in this lab.
  const counts = { total: labReports.length };
  for (const s of STATUS_LIST) counts[s] = labReports.filter((r) => r.status === s).length;

  // Page number from the URL, kept inside the real range.
  const pages = Math.max(1, Math.ceil(reports.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number.parseInt(params.page, 10) || 1), pages);
  const start = (page - 1) * PAGE_SIZE;
  const pageHref = (n) => {
    const query = new URLSearchParams();
    if (lab) query.set("lab", lab);
    if (status) query.set("status", status);
    if (n > 1) query.set("page", String(n));
    const text = query.toString();
    return text ? `/dashboard?${text}` : "/dashboard";
  };

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Every reported computer issue across the labs." />

      <StatGrid
        items={[
          { label: "Total reports", value: stats.total },
          { label: "Pending", value: stats.pending, status: STATUSES.PENDING },
          { label: "In Progress", value: stats.inProgress, status: STATUSES.IN_PROGRESS },
          { label: "Resolved", value: stats.resolved, status: STATUSES.RESOLVED },
        ]}
      />

      {/* key resets the lab picker when the URL changes */}
      <Filters key={`${lab}|${status}`} labs={labs} lab={lab} status={status} counts={counts} />

      {reports.length === 0 ? (
        <EmptyState
          title={lab || status ? "No reports match these filters" : "No reports yet"}
          message={lab || status ? "Try another lab or status, or clear the filters." : "New issue reports will appear here."}
        />
      ) : (
        <ReportsTable
          reports={reports.slice(start, start + PAGE_SIZE)}
          footer={
            <PagerControls
              from={start + 1}
              to={Math.min(start + PAGE_SIZE, reports.length)}
              total={reports.length}
              label="reports"
              className="border-t border-slate-900/[0.06]"
              prevHref={page > 1 ? pageHref(page - 1) : null}
              nextHref={page < pages ? pageHref(page + 1) : null}
            />
          }
        />
      )}
    </div>
  );
}
