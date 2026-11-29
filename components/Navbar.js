"use client";
// Top navigation bar: logo, links for the user's role, name, and Log out.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ROLE_LABELS, ROLES } from "@/lib/constants";
import Logo from "./Logo";
import SchoolStripe from "./SchoolStripe";
import Spinner from "./Spinner";

const HOME = { href: "/", label: "Home" };

const LINKS = {
  [ROLES.REPORTER]: [
    HOME,
    { href: "/report", label: "Report an Issue" },
    { href: "/my-reports", label: "My Reports" },
  ],
  [ROLES.IT_SUPPORT]: [HOME, { href: "/dashboard", label: "Dashboard" }],
  [ROLES.ADMIN]: [
    HOME,
    { href: "/dashboard", label: "Dashboard" },
    { href: "/admin/users", label: "Users" },
    { href: "/admin/report-form", label: "Report form" },
    { href: "/admin/audit", label: "Audit log" },
  ],
};

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function UserChip({ user }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
        {initials(user.name)}
      </span>
      <div className="leading-tight">
        <p className="text-sm font-medium text-slate-900">{user.name}</p>
        <p className="text-xs text-slate-500">{ROLE_LABELS[user.role]}</p>
      </div>
    </div>
  );
}

export default function Navbar({ user }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const links = LINKS[user.role] || [];

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  // "/" is active only on Home itself, not on every page.
  const isActive = (href) => pathname === href || (href !== "/" && pathname.startsWith(href + "/"));

  return (
    <header className="sticky top-0 z-20 border-b border-white/70 bg-white/65 shadow-[0_1px_0_rgb(15_23_42/0.04)] backdrop-blur-xl backdrop-saturate-150">
      <SchoolStripe className="h-[3px]" />
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <div className="flex h-full items-center gap-8">
          <Link href="/" aria-label="LabFix home" className="rounded-lg">
            <Logo />
          </Link>

          {/* Desktop links: the active page gets a blue underline */}
          <div className="hidden h-full items-stretch gap-1 md:flex">
            {links.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center px-3 text-sm font-medium transition-colors duration-150 ${
                    active ? "text-slate-900" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute inset-x-3 -bottom-px h-0.5 rounded-full ${active ? "bg-brand-700" : "bg-transparent"}`}
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="hidden items-center gap-4 md:flex">
          <UserChip user={user} />
          <span className="h-6 w-px bg-slate-200" aria-hidden="true" />
          <button
            onClick={logout}
            disabled={loggingOut}
            className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-600 transition-colors duration-150 hover:bg-white/70 hover:text-slate-900 disabled:opacity-60"
          >
            {loggingOut && <Spinner />}
            Log out
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-white/70 md:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
            {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </nav>

      {/* Mobile menu */}
      {menuOpen && (
        <div id="mobile-menu" className="border-t border-slate-900/[0.06] px-4 pt-3 pb-4 md:hidden">
          <div className="mb-3 px-2">
            <UserChip user={user} />
          </div>
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-lg px-3 text-[15px] font-medium ${
                  active ? "bg-brand-50 text-brand-800" : "text-slate-700 hover:bg-white/60"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <div className="mt-2 border-t border-slate-900/[0.06] pt-2">
            <button
              onClick={logout}
              disabled={loggingOut}
              className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-[15px] font-medium text-slate-600 hover:bg-white/60"
            >
              {loggingOut && <Spinner />}
              Log out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
