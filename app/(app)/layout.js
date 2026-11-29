// Layout for all logged-in pages: checks the session and shows the navbar.
import Navbar from "@/components/Navbar";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }) {
  const user = await requireUser(); // redirects to /login if logged out

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={{ name: user.name, role: user.role }} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">{children}</main>
      <footer className="border-t border-slate-900/[0.06]">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-slate-500 sm:px-6">
          LabFix · Computer Laboratory Issue Reporting System
        </p>
      </footer>
    </div>
  );
}
