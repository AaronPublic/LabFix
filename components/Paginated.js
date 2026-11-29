"use client";
// Shows a list a few items at a time, with Previous / Next buttons, so cards
// stay short and pages fit on one screen. The items are rendered on the
// server and passed in as children (each child is one <li>).
import { Children, useState } from "react";
import PagerControls from "./PagerControls";

export default function Paginated({ pageSize = 3, label = "items", className = "", controlsClassName = "border-t border-slate-900/[0.06]", children }) {
  const items = Children.toArray(children);
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const [page, setPage] = useState(1);
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;

  return (
    <>
      <ul className={className}>{items.slice(start, start + pageSize)}</ul>
      {pages > 1 && (
        <PagerControls
          from={start + 1}
          to={Math.min(start + pageSize, items.length)}
          total={items.length}
          label={label}
          className={controlsClassName}
          onPrev={current > 1 ? () => setPage(current - 1) : null}
          onNext={current < pages ? () => setPage(current + 1) : null}
        />
      )}
    </>
  );
}
