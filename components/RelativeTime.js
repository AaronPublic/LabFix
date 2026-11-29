// "3 days ago", with the exact date and time on hover.
import { formatDateTime, formatRelative } from "@/lib/format";

export default function RelativeTime({ iso, prefix = "" }) {
  return (
    <time dateTime={iso} title={formatDateTime(iso)}>
      {prefix}
      {formatRelative(iso)}
    </time>
  );
}
