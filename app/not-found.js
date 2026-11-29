import Link from "next/link";
import Logo from "@/components/Logo";
import SchoolStripe from "@/components/SchoolStripe";
import { buttonClass } from "@/lib/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col">
      <SchoolStripe className="h-[3px]" />
      <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        <Logo />
        <p className="mt-10 font-mono text-sm text-slate-500">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Page not found</h1>
        <p className="mt-2 max-w-sm text-slate-600">The page or report you are looking for does not exist or was moved.</p>
        <Link href="/" className={buttonClass("primary", "mt-8")}>
          Go to Home
        </Link>
      </div>
    </main>
  );
}
