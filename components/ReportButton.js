// Main call-to-action in school yellow: go to the Report an Issue form.
import Link from "next/link";
import { buttonClass } from "@/lib/ui";

export default function ReportButton() {
  return (
    <Link href="/report" className={buttonClass("accent")}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
      Report an Issue
    </Link>
  );
}
