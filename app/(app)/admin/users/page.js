// /admin/users: every account. Search, filter by role and status, then
// create an account, change a role, deactivate/reactivate or reset a password.
// Filters and the page number live in the URL, like the dashboard.
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import PagerControls from "@/components/PagerControls";
import UserAdmin, { NewUserButton } from "@/components/admin/UserAdmin";
import { ROLE_LABELS, ROLE_LIST, ROLES } from "@/lib/constants";
import { getUserCounts, listUsers } from "@/lib/data";
import { requireRole } from "@/lib/session";
import { buttonClass, inputClass } from "@/lib/ui";

export const metadata = { title: "Users · LabFix" };

const PAGE_SIZE = 10;
const STATUSES = { active: "Active", inactive: "Deactivated" };

export default async function UsersPage({ searchParams }) {
  const me = await requireRole(ROLES.ADMIN);
  const params = await searchParams;

  // Only accept values we know about.
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const role = ROLE_LIST.includes(params.role) ? params.role : "";
  const status = STATUSES[params.status] ? params.status : "";

  const [users, counts] = await Promise.all([
    listUsers({ q: q || undefined, role: role || undefined, active: status ? status === "active" : undefined }),
    getUserCounts(),
  ]);

  const pages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number.parseInt(params.page, 10) || 1), pages);
  const start = (page - 1) * PAGE_SIZE;
  const pageHref = (n) => {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (role) query.set("role", role);
    if (status) query.set("status", status);
    if (n > 1) query.set("page", String(n));
    const text = query.toString();
    return text ? `/admin/users?${text}` : "/admin/users";
  };
  const filtered = Boolean(q || role || status);

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Users"
        subtitle={`${counts.total} active account${counts.total === 1 ? "" : "s"}: ${counts[ROLES.REPORTER] || 0} reporters, ${counts[ROLES.IT_SUPPORT] || 0} IT Support, ${counts[ROLES.ADMIN] || 0} admins${counts.inactive ? `. ${counts.inactive} deactivated.` : "."}`}
        action={<NewUserButton />}
      />

      <form method="get" className="glass mb-3 flex flex-col gap-2 rounded-xl p-2 sm:flex-row sm:items-center">
        <label htmlFor="q" className="sr-only">
          Search by name or email
        </label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder="Search name or email" className={`${inputClass()} sm:flex-1`} />
        <div className="flex gap-2">
          <label htmlFor="role" className="sr-only">
            Role
          </label>
          <select id="role" name="role" defaultValue={role} className={`${inputClass()} sm:w-40`}>
            <option value="">All roles</option>
            {ROLE_LIST.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          <label htmlFor="status" className="sr-only">
            Status
          </label>
          <select id="status" name="status" defaultValue={status} className={`${inputClass()} sm:w-40`}>
            <option value="">All statuses</option>
            {Object.entries(STATUSES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={buttonClass("secondary", "flex-1")}>
            Apply
          </button>
          {filtered && (
            <Link href="/admin/users" className={buttonClass("ghost")}>
              Clear
            </Link>
          )}
        </div>
      </form>

      <UserAdmin
        users={users.slice(start, start + PAGE_SIZE)}
        meId={me.id}
        emptyTitle={filtered ? "No accounts match these filters" : "No accounts yet"}
        footer={
          users.length > PAGE_SIZE && (
            <PagerControls
              from={start + 1}
              to={Math.min(start + PAGE_SIZE, users.length)}
              total={users.length}
              label="accounts"
              className="border-t border-slate-900/[0.06]"
              prevHref={page > 1 ? pageHref(page - 1) : null}
              nextHref={page < pages ? pageHref(page + 1) : null}
            />
          )
        }
      />
    </div>
  );
}
