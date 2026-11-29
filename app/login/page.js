import { redirect } from "next/navigation";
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
  { title: "Snap a photo", text: "Take a picture of the broken computer." },
  { title: "Tell us where", text: "Pick the lab and the PC number." },
  { title: "Track the fix", text: "Follow it from Pending to Resolved." },
];

export default async function LoginPage() {
  // Already logged in? Go to your home page.
  const user = await getSession();
  if (user) redirect(ROLE_HOME[user.role] || "/");

  const showDemo = process.env.NODE_ENV !== "production";

  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      {/* Left: school-blue panel (a short banner on phones) */}
      <section className="flex flex-col bg-brand-900 text-white lg:w-[44%] lg:justify-between">
        <SchoolStripe className="h-1" />
        <div className="px-6 py-8 sm:px-10 lg:flex-1 lg:px-14 lg:pt-12">
          <Logo variant="light" />
          <h1 className="mt-8 max-w-md text-[28px] leading-tight font-semibold tracking-tight text-balance sm:text-4xl lg:mt-24">
            Spotted a broken computer? Report it in a minute.
          </h1>
          <p className="mt-4 max-w-md text-[15px] text-brand-100/90">
            LabFix sends lab PC problems straight to IT Support, and lets you follow each fix.
          </p>
        </div>

        <ol className="hidden px-14 pb-12 lg:block">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-4 py-2.5">
              <span className="tabular w-5 shrink-0 font-mono text-sm text-gold-400">0{i + 1}</span>
              <div>
                <p className="font-medium">{step.title}</p>
                <p className="text-sm text-brand-100/80">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Right: login form */}
      <section className="flex flex-1 items-center justify-center bg-white px-4 py-12 sm:px-6">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Log in</h2>
          <p className="mt-1.5 mb-8 text-[15px] text-slate-600">Use your university account.</p>
          <LoginForm />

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
      </section>
    </main>
  );
}
