import EmptyState from "@/components/EmptyState";
import Filters from "@/components/Filters";
import PageHeader from "@/components/PageHeader";
import ReportsTable from "@/components/ReportsTable";
import StatGrid from "@/components/StatGrid";
import { ROLES, STATUSES, STATUS_LIST } from "@/lib/constants";
import { getLabs, getReportStats, getReports } from "@/lib/data";
import { requireRole } from "@/lib/session";

export const metadata = { title: "Dashboard · LabFix" };

export default async function DashboardPage({ searchParams }) {
  await requireRole(ROLES.IT_SUPPORT); // server-side role check

  const params = await searchParams; // searchParams is async in Next.js 16
  const labs = await getLabs();

  // Only accept filter values we know about. Ignore anything else.
  const lab = labs.some((l) => l.id === params.lab) ? params.lab : "";
  const status = STATUS_LIST.includes(params.status) ? params.status : "";

  const [stats, labReports] = await Promise.all([getReportStats(), getReports({ labId: lab || undefined })]);
  const reports = status ? labReports.filter((r) => r.status === status) : labReports;

  // Tab counts follow the chosen lab, so "Pending 2" means 2 in this lab.
  const counts = { total: labReports.length };
  for (const s of STATUS_LIST) counts[s] = labReports.filter((r) => r.status === s).length;

  const labName = labs.find((l) => l.id === lab)?.name;

  return (
    <div>
      <PageHeader eyebrow="IT Support" title="Dashboard" subtitle="Every reported computer issue across the labs." />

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
        <>
          <p className="mb-2 text-sm text-slate-500" aria-live="polite">
            {reports.length} report{reports.length === 1 ? "" : "s"}
            {status && ` · ${status}`}
            {labName && ` · ${labName}`}
          </p>
          <ReportsTable reports={reports} />
        </>
      )}
    </div>
  );
}
