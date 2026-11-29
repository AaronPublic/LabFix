// Every lab with its open issues, shown as PC chips colored by status.
// Reporters use it to check if a PC is already reported; IT Support uses
// it to spot the busiest lab (chips and lab names link to the dashboard).
import Link from "next/link";
import { statusStyle } from "@/lib/status-styles";
import HomeSection from "./HomeSection";
import Paginated from "./Paginated";

function PcChip({ pc, linkReports }) {
  const style = statusStyle(pc.status);
  const className = `inline-flex min-h-7 items-center gap-1.5 rounded-md px-2 font-mono text-xs font-medium ring-1 ring-inset ${style.badge}`;
  const content = (
    <>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {pc.pcNumber}
      <span className="sr-only"> ({pc.status})</span>
    </>
  );

  return linkReports ? (
    <Link href={`/dashboard/reports/${pc.reportId}`} title={`${pc.reportId} · ${pc.status}`} className={`${className} transition-opacity hover:opacity-80`}>
      {content}
    </Link>
  ) : (
    <span title={pc.status} className={className}>
      {content}
    </span>
  );
}

export default function LabStatusBoard({ labs, linkReports = false, pageSize = 4 }) {
  const totalOpen = labs.reduce((sum, lab) => sum + lab.open.length, 0);

  return (
    <HomeSection
      id="lab-status"
      title="Lab status"
      subtitle={linkReports ? `${totalOpen} open across ${labs.length} labs` : "Already reported. No need to report again."}
    >
      <Paginated pageSize={pageSize} label="labs" className="flex-1 divide-y divide-slate-900/[0.06]">
        {labs.map((lab) => (
          <li key={lab.id} className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
            <div className="min-w-0">
              {linkReports ? (
                <Link href={`/dashboard?lab=${lab.id}`} className="text-sm font-medium text-slate-900 hover:text-brand-700 hover:underline">
                  {lab.name}
                </Link>
              ) : (
                <p className="text-sm font-medium text-slate-900">{lab.name}</p>
              )}
              <p className="truncate text-xs text-slate-500">{lab.building}</p>
            </div>
            {lab.open.length ? (
              <div className="flex flex-wrap justify-end gap-1.5">
                {lab.open.map((pc) => (
                  <PcChip key={pc.reportId} pc={pc} linkReports={linkReports} />
                ))}
              </div>
            ) : (
              <p className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand-700">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M5 13l4 4L19 7" />
                </svg>
                All working
              </p>
            )}
          </li>
        ))}
      </Paginated>
    </HomeSection>
  );
}
