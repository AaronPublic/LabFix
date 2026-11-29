import { buttonClass } from "@/lib/ui";
import Spinner from "./Spinner";

// Submit button that shows a spinner and is disabled while loading.
// variant: "primary" (school blue) | "accent" (school yellow)
export default function SubmitButton({ loading, loadingText = "Please wait...", children, className = "", variant = "primary" }) {
  return (
    <button type="submit" disabled={loading} aria-busy={loading} className={buttonClass(variant, className)}>
      {loading && <Spinner />}
      {loading ? loadingText : children}
    </button>
  );
}
