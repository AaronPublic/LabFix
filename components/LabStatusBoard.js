// Every lab with its open issues, shown as PC chips colored by status.
// Reporters use it to check if a PC is already reported; IT Support uses
// it to spot the busiest lab (chips and lab names link to the dashboard).
import Link from "next/link";
import { statusStyle } from "@/lib/status-styles";
import HomeSection from "./HomeSection";
import Paginated from "./Paginated";

const LAB_ICON = (
  <>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  </>
);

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

// Big number tile: how many PCs in this lab still need fixing.
function OpenCount({ count }) {
  return count ? (
    <span className="tabular flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-crimson-50 text-crimson-700 ring-1 ring-crimson-200 ring-inset">
      <span className="text-lg leading-none font-bold">{count}</span>
      <span className="mt-0.5 text-[9px] leading-none font-medium tracking-wide uppercase">open</span>
    </span>
  ) : (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200 ring-inset">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
        <path d="M5 13l4 4L19 7" />
      </svg>
      <span className="sr-only">All PCs working</span>
    </span>
  );
}

export default function LabStatusBoard({ labs, linkReports = false, pageSize = 4 }) {
  const totalOpen = labs.reduce((sum, lab) => sum + lab.open.length, 0);

  return (
    <HomeSection
      id="lab-status"
      title="Lab status"
      icon={LAB_ICON}
      count={totalOpen}
      subtitle={linkReports ? `Open issues across ${labs.length} labs` : "Already reported. No need to report again."}
    >
      <Paginated pageSize={pageSize} label="labs" className="flex-1 divide-y divide-slate-900/[0.06]">
        {labs.map((lab) => (
          <li key={lab.id} className="flex items-center gap-3 px-5 py-3.5">
            <OpenCount count={lab.open.length} />
            <div className="min-w-0 flex-1">
              {linkReports ? (
                <Link href={`/dashboard?lab=${lab.id}`} className="text-[15px] font-semibold text-slate-900 hover:text-brand-700 hover:underline">
                  {lab.name}
                </Link>
              ) : (
                <p className="text-[15px] font-semibold text-slate-900">{lab.name}</p>
              )}
              <p className="truncate text-xs text-slate-500">{lab.building}</p>
            </div>
            {lab.open.length > 0 ? (
              <div className="flex max-w-[45%] flex-wrap justify-end gap-1.5">
                {lab.open.map((pc) => (
                  <PcChip key={pc.reportId} pc={pc} linkReports={linkReports} />
                ))}
              </div>
            ) : (
              <p className="shrink-0 text-xs font-medium text-brand-700">All working</p>
            )}
          </li>
        ))}
      </Paginated>
    </HomeSection>
  );
}
