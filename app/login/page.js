import { redirect } from "next/navigation";
import LabIllustration from "@/components/LabIllustration";
import LoginForm from "@/components/LoginForm";
import Logo from "@/components/Logo";
import SchoolStripe from "@/components/SchoolStripe";
import { ROLE_HOME } from "@/lib/constants";
import { getSession } from "@/lib/session";

export const metadata = { title: "Log in · LabFix" };

// Demo accounts are shown ONLY in development, never in production.
const DEMO_ACCOUNTS = [
  { role: "Reporter (student/faculty)", email: "reporter@labfix.edu", password: "Reporter123!" },
  { role: "IT Support", email: "itsupport@labfix.edu", password: "Support123!" },
];

const STEPS = [
  { title: "Snap a photo", text: "Of the broken PC" },
  { title: "Tell us where", text: "Lab and PC number" },
  { title: "Track the fix", text: "Pending to Resolved" },
];

export default async function LoginPage() {
  // Already logged in? Go to your home page.
  const user = await getSession();
  if (user) redirect(ROLE_HOME[user.role] || "/");

  const showDemo = process.env.NODE_ENV !== "production";

  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      {/* Left: school-blue panel (a short banner on phones) */}
      <section className="relative isolate flex flex-col overflow-hidden bg-brand-900 text-white lg:w-[46%]">
        {/* Soft background: a faint dot grid that fades out, and one gentle glow. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 [background-image:radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
        />
        <div aria-hidden="true" className="absolute -top-40 -right-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-brand-500/25 blur-3xl" />

        <SchoolStripe className="h-1" />

        <div className="flex flex-1 flex-col px-6 py-8 sm:px-10 lg:px-14 lg:py-12">
          <Logo variant="light" />

          <div className="mt-8 lg:mt-14">
            <h1 className="max-w-md text-[28px] leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
              Spotted a broken computer? <span className="text-gold-300">Report it in a minute.</span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-brand-100/85">
              LabFix sends lab PC problems straight to IT Support, and lets you follow each fix.
            </p>
          </div>

          <div className="mt-10 hidden max-w-sm lg:block">
            <LabIllustration />
          </div>

          <ol className="mt-auto hidden grid-cols-3 gap-4 border-t border-white/10 pt-6 lg:grid">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="font-mono text-xs text-gold-300">0{i + 1}</span>
                <p className="mt-1 text-sm font-medium">{step.title}</p>
                <p className="text-xs text-brand-100/70">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Right: login form */}
      <section className="flex flex-1 flex-col bg-white px-4 sm:px-6">
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">
            <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 018 0v4" />
              </svg>
            </span>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h2>
            <p className="mt-1.5 mb-8 text-[15px] text-slate-600">Log in with your university account.</p>
            <LoginForm />

            <p className="mt-6 text-sm text-slate-500">
              Forgot your password? Ask IT Support at the computer lab office.
            </p>

            {showDemo && (
              <div className="mt-10 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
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
          </div>
        </div>
        <p className="py-5 text-center text-xs text-slate-500">LabFix · Computer Laboratory Issue Reporting System</p>
      </section>
    </main>
  );
}
