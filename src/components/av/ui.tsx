import { useState, type ReactNode } from "react";
import { ChevronDown, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function StageHeader({ n, title, sub }: { n: string; title: string; sub?: string }) {
  return (
    <div className="animate-rise">
      <div className="text-xs font-semibold tracking-[0.3em] text-primary">STAGE {n}</div>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-foreground xl:text-5xl">{title}</h1>
      {sub && <p className="mt-3 max-w-xl text-base text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function PrimaryButton({ children, onClick, disabled, className }: { children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold tracking-wide text-primary-foreground shadow-[0_8px_30px_-8px_var(--primary)] transition hover:bg-primary-glow disabled:cursor-not-allowed disabled:opacity-40",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-xs font-medium text-muted-foreground transition hover:border-primary/60 hover:text-foreground", className)}
    >
      {children}
    </button>
  );
}

export function Chip({ active, onClick, children, tone = "primary" }: { active: boolean; onClick: () => void; children: ReactNode; tone?: "primary" | "warning" }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-10 rounded-md border px-4 text-sm font-medium transition",
        active
          ? tone === "warning"
            ? "border-warning/70 bg-warning/10 text-foreground"
            : "border-primary bg-primary/15 text-foreground"
          : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, size = "md" }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void; size?: "md" | "lg" }) {
  return (
    <div role="tablist" className="inline-flex max-w-full overflow-x-auto rounded-lg border border-border bg-card/60 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          role="tab"
          type="button"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "whitespace-nowrap rounded-md px-4 font-medium transition",
            size === "lg" ? "py-2.5 text-sm" : "py-1.5 text-xs",
            value === o.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Disclosure({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("border-t border-border", className)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between py-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground">
        {label}
        <ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180")} />
      </button>
      {open && <div className="animate-rise pb-4 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function CheckRow({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 py-1.5 text-sm">
      <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full", ok ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive")}>
        {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
      </span>
      <span className={ok ? "text-foreground/90" : "text-foreground"}>{children}</span>
    </li>
  );
}

export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((i) => (
        <li key={i} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />{i}</li>
      ))}
    </ul>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-1.5 text-sm text-foreground/90">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn("relative h-5 w-9 shrink-0 rounded-full transition", checked ? "bg-primary" : "bg-muted")}>
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-foreground transition-all", checked ? "left-4.5" : "left-0.5")} />
      </button>
    </label>
  );
}

export function Seal({ ok, size = 120 }: { ok: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={cn("animate-seal shrink-0", ok ? "text-success" : "text-destructive")} aria-hidden>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      <circle cx="60" cy="60" r="48" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.5" />
      {Array.from({ length: 36 }).map((_, i) => {
        const a = (i / 36) * Math.PI * 2;
        return <line key={i} x1={60 + Math.cos(a) * 51} y1={60 + Math.sin(a) * 51} x2={60 + Math.cos(a) * 54} y2={60 + Math.sin(a) * 54} stroke="currentColor" strokeOpacity="0.6" />;
      })}
      {ok ? <path d="M42 61 l12 12 l24 -26" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M45 45 L75 75 M75 45 L45 75" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />}
    </svg>
  );
}

export const Disclaimer = () => (
  <p className="text-[11px] leading-relaxed text-muted-foreground/70">
    This application is an educational demonstration of a proposed federal autonomous vehicle safety policy. Simulation results and certification decisions are illustrative and do not represent actual regulatory approval.
  </p>
);
