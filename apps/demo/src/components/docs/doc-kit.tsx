import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Scrollable doc page shell with a title/eyebrow/lede header. */
export function DocPage({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow?: string;
  title: string;
  lede?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex-1 overflow-y-auto">
      <article className="mx-auto w-full max-w-3xl px-6 py-12 md:px-10">
        <header className="animate-fade-up">
          {eyebrow && (
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground/70">
              {eyebrow}
            </p>
          )}
          <h1 className="font-heading text-3xl font-semibold tracking-tight md:text-4xl">
            {title}
          </h1>
          {lede && (
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
              {lede}
            </p>
          )}
        </header>
        <div className="mt-10 space-y-12">{children}</div>
      </article>
    </div>
  );
}

/** A titled section with an anchor id. */
export function DocSection({
  id,
  title,
  kicker,
  children,
}: {
  id?: string;
  title: string;
  kicker?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      {kicker && (
        <p className="mb-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground/70">
          {kicker}
        </p>
      )}
      <h2 className="font-heading text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <div className="mt-4 space-y-4 text-[14.5px] leading-relaxed text-foreground/85">
        {children}
      </div>
    </section>
  );
}

/** Inline code / symbol. */
export function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded-md bg-black/[0.06] px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">
      {children}
    </code>
  );
}

/** A monospace signature banner (import / type / call shape). */
export function Signature({ children }: { children: React.ReactNode }) {
  return (
    <div className="glass-soft rounded-xl px-4 py-2.5 font-mono text-[12.5px] text-foreground/90">
      {children}
    </div>
  );
}

type Prop = {
  name: string;
  type: string;
  required?: boolean;
  desc: React.ReactNode;
};

/** Compact API reference table for params / return fields. */
export function PropsTable({ rows }: { rows: Prop[] }) {
  return (
    <div className="glass-soft overflow-hidden rounded-2xl">
      <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.8fr)] gap-x-4 border-b border-[var(--glass-border)] px-4 py-2 text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground/70">
        <span>Name</span>
        <span>Type</span>
        <span>Description</span>
      </div>
      {rows.map((r) => (
        <div
          key={r.name}
          className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.8fr)] gap-x-4 border-b border-[var(--glass-border)] px-4 py-3 last:border-b-0"
        >
          <span className="font-mono text-[12.5px] text-foreground">
            {r.name}
            {r.required && <span className="text-destructive"> *</span>}
          </span>
          <span className="font-mono text-[12px] break-words text-muted-foreground">
            {r.type}
          </span>
          <span className="text-[13px] leading-snug text-foreground/80">
            {r.desc}
          </span>
        </div>
      ))}
    </div>
  );
}

/** A soft aside for tips / warnings. */
export function Callout({
  icon: Icon,
  title,
  children,
  tone = "neutral",
}: {
  icon?: LucideIcon;
  title?: string;
  children: React.ReactNode;
  tone?: "neutral" | "warn";
}) {
  return (
    <div
      className={cn(
        "glass-soft rounded-2xl p-4",
        tone === "warn" && "border-destructive/25"
      )}
    >
      <div className="flex gap-3">
        {Icon && (
          <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-black/[0.06] text-foreground/70">
            <Icon className="size-3.5" />
          </div>
        )}
        <div className="text-[13.5px] leading-relaxed text-foreground/80">
          {title && (
            <p className="mb-1 font-medium text-foreground">{title}</p>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}

/** Small pill/tag. */
export function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="glass-soft inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
      {children}
    </span>
  );
}

/** "Next / related" link cards at the bottom of a page. */
export function DocLinks({
  links,
}: {
  links: { title: string; desc: string; href: string }[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="glass-soft glass-hover group/link rounded-2xl p-4"
        >
          <div className="flex items-center justify-between">
            <p className="font-heading text-sm font-semibold tracking-tight">
              {l.title}
            </p>
            <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
          </div>
          <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
            {l.desc}
          </p>
        </Link>
      ))}
    </div>
  );
}
