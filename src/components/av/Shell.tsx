import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, MoreHorizontal, RotateCcw } from "lucide-react";
import { STAGES, useAv } from "@/lib/av/store";
import { cn } from "@/lib/utils";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden className="text-primary">
        <path d="M12 2 L21 6.5 V12c0 5-3.8 8.6-9 10-5.2-1.4-9-5-9-10V6.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 12.2l2.7 2.7L16.2 9.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className="text-sm font-bold tracking-[0.22em] text-foreground">AV CERTIFY</span>
    </Link>
  );
}

export function StageShell({ children }: { children: ReactNode }) {
  const av = useAv();
  const loc = useLocation();
  const idx = STAGES.findIndex((s) => s.path === loc.pathname);
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-background lg:h-screen lg:min-h-[720px]">
      <header className="relative z-30 border-b border-border">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-4 px-4 lg:gap-8 lg:px-8">
          <Logo />
          <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto lg:justify-center" aria-label="Certification stages">
            {STAGES.map((s, i) => (
              <Link key={s.path} to={s.path} className={cn("group flex shrink-0 items-center gap-2 rounded px-2 lg:px-3 py-2 text-xs font-medium tracking-wide transition", i === idx ? "text-foreground" : i < idx ? "text-foreground/70 hover:text-foreground" : "text-muted-foreground hover:text-foreground")}>
                <span className={cn("tabular", i <= idx ? "text-primary" : "")}>{s.n}</span>
                <span>{s.name}</span>
                {i < STAGES.length - 1 && <span className="ml-2 hidden h-px w-8 bg-border lg:block" />}
              </Link>
            ))}
          </nav>
          <div className="hidden w-36 text-right md:block">
            {av.mode === "demo" ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 px-3 py-1 text-[11px] font-semibold tracking-[0.15em] text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" /> DEMO MODE
              </span>
            ) : (
              <span className="text-[11px] tracking-[0.15em] text-muted-foreground">PROPOSED POLICY</span>
            )}
          </div>
        </div>
        <div className="h-px bg-border">
          <div className="h-px bg-primary transition-all duration-700" style={{ width: `${((idx + 1) / STAGES.length) * 100}%` }} />
        </div>
      </header>
      <main key={loc.pathname} className="relative min-h-0 flex-1 animate-rise overflow-y-auto">{children}</main>
      {av.mode === "demo" && <DemoBar idx={idx} />}
    </div>
  );
}

const RESET_BY_STAGE = ["resetOdd", "resetTest", "resetCertify", "resetMonitor"] as const;

function DemoBar({ idx }: { idx: number }) {
  const av = useAv();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [menu]);
  const prev = STAGES[idx - 1];
  const next = STAGES[idx + 1];
  const resetKey = RESET_BY_STAGE[idx];
  return (
    <div className="relative z-40 flex justify-center border-t border-border py-2">
      <div ref={ref} className="relative flex items-center gap-1 rounded-full border border-border bg-card/90 p-1">
        <button type="button" disabled={!prev} onClick={() => prev ? navigate({ to: prev.path }) : navigate({ to: "/" })} className="flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30">
          <ChevronLeft className="h-4 w-4" /> <span className="hidden sm:inline">Previous Stage</span><span className="sm:hidden">Back</span>
        </button>
        <button type="button" disabled={!resetKey} onClick={() => resetKey && av[resetKey]()} className="flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30">
          <RotateCcw className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Reset Scenario</span><span className="sm:hidden">Reset</span>
        </button>
        <button type="button" disabled={!next} onClick={() => next && navigate({ to: next.path })} className="flex h-9 items-center gap-1 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-glow disabled:opacity-30">
          <span className="hidden sm:inline">Next Stage</span><span className="sm:hidden">Next</span> <ChevronRight className="h-4 w-4" />
        </button>
        <button type="button" aria-label="More demo options" onClick={() => setMenu(!menu)} className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground">
          <MoreHorizontal className="h-4 w-4" />
        </button>
        {menu && (
          <div className="absolute bottom-12 right-0 w-44 rounded-lg border border-border bg-popover p-1 shadow-2xl">
            <button type="button" onClick={() => { av.start("demo"); setMenu(false); navigate({ to: "/define" }); }} className="w-full rounded px-3 py-2 text-left text-xs text-foreground hover:bg-accent">Restart Demo</button>
            <button type="button" onClick={() => { av.start("manual"); setMenu(false); navigate({ to: "/" }); }} className="w-full rounded px-3 py-2 text-left text-xs text-foreground hover:bg-accent">Exit Demo</button>
          </div>
        )}
      </div>
    </div>
  );
}
