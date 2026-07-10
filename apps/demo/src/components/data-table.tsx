"use client";

import { Inbox } from "lucide-react";

type DataTableProps = {
  title?: string;
  subtitle?: string;
  data: Record<string, unknown>[];
};

/** Turn a key like "full_name" / "fullName" into "Full Name". */
function humanize(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Render any cell value as readable text. */
function formatCell(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/**
 * Generic table: derives its columns from the data's keys, so it renders any
 * array of objects. Shows an optional title + subtitle above the table.
 */
export function DataTable({ title, subtitle, data }: DataTableProps) {
  // Union of keys across rows, preserving first-seen order.
  const columns = Array.from(
    data.reduce<Set<string>>((keys, row) => {
      Object.keys(row ?? {}).forEach((k) => keys.add(k));
      return keys;
    }, new Set())
  );

  return (
    <div className="flex h-full flex-col p-6">
      {(title || subtitle) && (
        <div className="animate-fade-up mb-4 shrink-0">
          {title && (
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          )}
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
      )}

      {data.length === 0 || columns.length === 0 ? (
        <div className="animate-fade-up flex flex-1 flex-col items-center justify-center gap-3 text-center text-muted-foreground">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-black/[0.04]">
            <Inbox className="size-6" />
          </div>
          <p className="text-sm">No records to display.</p>
        </div>
      ) : (
        <div className="animate-fade-up min-h-0 flex-1 overflow-auto rounded-2xl border border-[var(--glass-border)] bg-white/40 backdrop-blur-md">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10">
              <tr className="bg-white/70 backdrop-blur-md">
                {columns.map((col) => (
                  <th
                    key={col}
                    className="border-b border-[var(--glass-border)] px-3.5 py-2.5 text-left text-xs font-semibold tracking-wide text-muted-foreground"
                  >
                    {humanize(col)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr
                  key={i}
                  className="border-b border-[var(--glass-border)] last:border-0 transition-colors hover:bg-black/[0.03]"
                >
                  {columns.map((col) => (
                    <td
                      key={col}
                      className="max-w-[260px] truncate px-3.5 py-2.5 align-top"
                      title={formatCell(row?.[col])}
                    >
                      {formatCell(row?.[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
