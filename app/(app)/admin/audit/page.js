// /admin/audit: the full audit log (Admin only). Newest first, 25 per page.
// Filter by kind of event, by person and by date range. Everything is in the
// URL (?action=&actor=&from=&to=&page=), so a filtered view can be shared.
import Link from "next/link";
import { auditDot, AuditSummary } from "@/components/ActivityList";
import EmptyState from "@/components/EmptyState";
import PageHeader from "@/components/PageHeader";
import PagerControls from "@/components/PagerControls";
import RoleBadge from "@/components/RoleBadge";
import { AUDIT_LABELS, ROLES, TIME_ZONE } from "@/lib/constants";
import { getAuditActors, getAuditLog } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { requireRole } from "@/lib/session";
import { buttonClass, cardClass, inputClass } from "@/lib/ui";

export const metadata = { title: "Audit log · LabFix" };

const PAGE_SIZE = 25;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// "2026-11-29" in the school's time zone -> the UTC instant that day starts.
// The Philippines has no daylight saving, so the offset is fixed.
function startOfLocalDay(date) {
  const offset = TIME_ZONE === "Asia/Manila" ? "+08:00" : "Z";
  const value = new Date(`${date}T00:00:00${offset}`);
  return Number.isNaN(value.getTime()) ? null : value;
}

export default async function AuditPage({ searchParams }) {
  await requireRole(ROLES.ADMIN);
  const params = await searchParams;
  const actors = await getAuditActors();

  // Only accept values we know about.
  const action = AUDIT_LABELS[params.action] ? params.action : "";
  const actor = actors.some((a) => a.id === params.actor) ? params.actor : "";
  const from = DATE.test(params.from || "") ? params.from : "";
  const to = DATE.test(params.to || "") ? params.to : "";
  const fromDate = from ? startOfLocalDay(from) : null;
  // "To" includes that whole day.
  const toDate = to ? startOfLocalDay(to) : null;
  if (toDate) toDate.setUTCDate(toDate.getUTCDate() + 1);

  const requested = Math.max(1, Number.parseInt(params.page, 10) || 1);
  const filters = {
    action: action || undefined,
    actorId: actor || undefined,
    from: fromDate?.toISOString(),
    to: toDate?.toISOString(),
  };
  let { items, total } = await getAuditLog({ ...filters, limit: PAGE_SIZE, offset: (requested - 1) * PAGE_SIZE });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requested, pages);
  if (page !== requested) ({ items, total } = await getAuditLog({ ...filters, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }));
  const start = (page - 1) * PAGE_SIZE;

  const pageHref = (n) => {
    const query = new URLSearchParams();
    if (action) query.set("action", action);
    if (actor) query.set("actor", actor);
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    if (n > 1) query.set("page", String(n));
    const text = query.toString();
    return text ? `/admin/audit?${text}` : "/admin/audit";
  };
  const filtered = Boolean(action || actor || from || to);

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Audit log"
        subtitle="Every report update, login and admin change: who did it and when. Only Admins can see this page."
      />

      <form method="get" className="glass mb-3 grid grid-cols-2 gap-2 rounded-xl p-2 lg:flex lg:items-end">
        <div className="col-span-2 lg:w-52">
          <label htmlFor="action" className="mb-1 block px-1 text-xs font-medium text-slate-600">
            Event
          </label>
          <select id="action" name="action" defaultValue={action} className={inputClass()}>
            <option value="">All events</option>
            {Object.entries(AUDIT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-2 lg:w-52">
          <label htmlFor="actor" className="mb-1 block px-1 text-xs font-medium text-slate-600">
            Person
          </label>
          <select id="actor" name="actor" defaultValue={actor} className={inputClass()}>
            <option value="">Everyone</option>
            {actors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="from" className="mb-1 block px-1 text-xs font-medium text-slate-600">
            From
          </label>
          <input id="from" name="from" type="date" defaultValue={from} className={inputClass()} />
        </div>
        <div>
          <label htmlFor="to" className="mb-1 block px-1 text-xs font-medium text-slate-600">
            To
          </label>
          <input id="to" name="to" type="date" defaultValue={to} className={inputClass()} />
        </div>
        <div className="col-span-2 flex gap-2 lg:ml-auto">
          <button type="submit" className={buttonClass("secondary", "flex-1")}>
            Apply
          </button>
          {filtered && (
            <Link href="/admin/audit" className={buttonClass("ghost")}>
              Clear
            </Link>
          )}
        </div>
      </form>

      {items.length === 0 ? (
        <EmptyState
          title={filtered ? "No events match these filters" : "Nothing logged yet"}
          message={filtered ? "Try another event, person or date range." : "Events appear here as people use LabFix."}
        />
      ) : (
        <div className={`overflow-hidden ${cardClass}`}>
          <ol className="divide-y divide-slate-900/[0.06]">
            {items.map((e) => (
              <li key={e.id} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 px-5 py-3.5 sm:grid-cols-[auto_1fr_auto]">
                <span className={`mt-1.5 h-2.5 w-2.5 rounded-full ${auditDot(e)}`} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-semibold text-slate-900">{e.actorName}</span>
                    <RoleBadge role={e.actorRole} />
                    <span className="rounded-md bg-slate-900/[0.05] px-1.5 py-0.5 text-xs font-medium text-slate-600">
                      {AUDIT_LABELS[e.action] || e.action}
                    </span>
                  </p>
                  <p className="mt-1 text-sm break-words text-slate-700">
                    <AuditSummary entry={e} />
                  </p>
                  {e.details?.remarks && <p className="mt-0.5 text-xs break-words text-slate-500">Remark: {e.details.remarks}</p>}
                  {e.details?.changes?.length > 4 && <p className="mt-0.5 text-xs break-words text-slate-500">{e.details.changes.join(", ")}</p>}
                </div>
                <p className="col-start-2 text-xs text-slate-500 sm:col-start-3 sm:row-start-1 sm:text-right">
                  <time dateTime={e.at}>{formatDateTime(e.at)}</time>
                  {e.ip && <span className="block font-mono text-[11px] text-slate-400">{e.ip}</span>}
                </p>
              </li>
            ))}
          </ol>
          <PagerControls
            from={start + 1}
            to={start + items.length}
            total={total}
            label="events"
            className="border-t border-slate-900/[0.06]"
            prevHref={page > 1 ? pageHref(page - 1) : null}
            nextHref={page < pages ? pageHref(page + 1) : null}
          />
        </div>
      )}
    </div>
  );
}
