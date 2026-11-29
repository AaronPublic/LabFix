import { redirect } from "next/navigation";
import LiveTicket from "@/components/LiveTicket";
import Footer from "@/components/Footer";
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
  {
    title: "Snap a photo",
    text: "Of the broken PC",
    icon: (
      <>
        <path d="M3 8a2 2 0 012-2h2l2-2h6l2 2h2a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
        <circle cx="12" cy="13" r="3.5" />
      </>
    ),
  },
  {
    title: "Tell us where",
    text: "Lab and PC number",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </>
    ),
  },
  { title: "Track the fix", text: "Pending to Resolved", icon: <path d="M3 12h4l3 8 4-16 3 8h4" /> },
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
        <div aria-hidden="true" className="absolute -top-40 -right-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-brand-500/30 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-48 -left-32 -z-10 h-[26rem] w-[26rem] rounded-full bg-gold-400/10 blur-3xl" />
        <div aria-hidden="true" className="absolute top-1/2 -right-24 -z-10 h-72 w-72 rounded-full bg-crimson-500/10 blur-3xl" />
        {/* Thin rings behind the monitor, like a radar ping from the lab */}
        <div aria-hidden="true" className="absolute top-[58%] left-[42%] -z-10 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
          <div className="h-[34rem] w-[34rem] rounded-full border border-white/[0.05]" />
          <div className="absolute inset-16 rounded-full border border-white/[0.06]" />
          <div className="absolute inset-32 rounded-full border border-white/[0.07]" />
        </div>

        <SchoolStripe className="h-1" />

        <div className="flex flex-1 flex-col px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
          <Logo variant="light" />

          <div className="mt-8">
            <h1 className="max-w-md text-[28px] leading-tight font-semibold tracking-tight text-balance sm:text-[34px]">
              Spotted a broken computer? <span className="text-gold-300">Report it in a minute.</span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-brand-100/85">
              LabFix sends lab PC problems straight to IT Support, and lets you follow each fix.
            </p>
          </div>

          <div className="my-auto hidden py-6 lg:block lg:px-10">
            <LiveTicket />
          </div>

          <ol className="hidden grid-cols-3 gap-3 lg:grid">
            {STEPS.map((step, i) => (
              <li key={step.title} className="glass-dark rounded-xl p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-gold-300">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                      {step.icon}
                    </svg>
                  </span>
                  <span className="font-mono text-[11px] text-white/40">0{i + 1}</span>
                </div>
                <p className="mt-2.5 text-sm font-medium">{step.title}</p>
                <p className="text-xs text-brand-100/70">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Right: login form */}
      <section className="flex flex-1 flex-col px-4 sm:px-6">
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="glass w-full max-w-md rounded-3xl p-6 sm:p-10">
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
          </div>
        </div>
        <Footer compact className="" />
      </section>
    </main>
  );
}
