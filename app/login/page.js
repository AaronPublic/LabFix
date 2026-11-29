import Link from "next/link";
import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import LoginForm from "@/components/LoginForm";
import { ROLE_HOME } from "@/lib/constants";
import { getSession } from "@/lib/session";

export const metadata = { title: "Log in · LabFix" };

// Demo accounts are shown ONLY in development, never in production.
const DEMO_ACCOUNTS = [
  { role: "Reporter (student/faculty)", email: "reporter@labfix.edu", password: "Reporter123!" },
  { role: "IT Support", email: "itsupport@labfix.edu", password: "Support123!" },
];

export default async function LoginPage() {
  // Already logged in? Go to your home page.
  const user = await getSession();
  if (user) redirect(ROLE_HOME[user.role] || "/");

  const showDemo = process.env.NODE_ENV !== "production";

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in with your university account."
      icon={
        <>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 018 0v4" />
        </>
      }
    >
      <LoginForm />

      <p className="mt-6 text-sm text-slate-500">
        Forgot your password? Ask IT Support at the computer lab office.
      </p>

      <p className="mt-6 border-t border-slate-900/[0.06] pt-6 text-center text-sm text-slate-600">
        New to LabFix?{" "}
        <Link href="/register" className="font-semibold text-brand-700 hover:text-brand-800 hover:underline">
          Create an account
        </Link>
      </p>

      {showDemo && (
        <div className="glass-inset mt-8 rounded-xl p-4 text-sm">
          <p className="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">Demo accounts · development only</p>
          <ul className="space-y-2 text-slate-700">
            {DEMO_ACCOUNTS.map((acc) => (
              <li key={acc.email}>
                <p className="font-medium text-slate-900">{acc.role}</p>
                <p className="font-mono text-xs break-all">
                  {acc.email} / {acc.password}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AuthShell>
  );
}
