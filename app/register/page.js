import Link from "next/link";
import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import RegisterForm from "@/components/RegisterForm";
import { ROLE_HOME } from "@/lib/constants";
import { getSession } from "@/lib/session";
import { getAllowedDomains } from "@/lib/validation";

export const metadata = { title: "Create account · LabFix" };

export default async function RegisterPage() {
  // Already logged in? Go to your home page.
  const user = await getSession();
  if (user) redirect(ROLE_HOME[user.role] || "/");

  // The first allowed domain is used as the example in the email field.
  const [domain] = getAllowedDomains();

  return (
    <AuthShell
      title="Create your account"
      subtitle="For students and faculty. Use your university email."
      icon={
        <>
          <circle cx="10" cy="8" r="4" />
          <path d="M3 20a7 7 0 0114 0M19 8v6M16 11h6" />
        </>
      }
    >
      <RegisterForm domain={domain} />

      <p className="mt-6 border-t border-slate-900/[0.06] pt-6 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-700 hover:text-brand-800 hover:underline">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
