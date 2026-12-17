import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-border/60 bg-card/40 px-6 py-14 text-center ${className}`}
    >
      <div
        className="oul-grid pointer-events-none absolute inset-0 opacity-40"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-20 inset-s-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-primary-500/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative">
        {icon && (
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border/70 bg-elevated text-muted-foreground shadow-oul-sm">
            {icon}
          </div>
        )}
        <p className="text-[15px] font-semibold tracking-tight text-foreground">
          {title}
        </p>
        {description && (
          <p className="mx-auto mt-2 max-w-sm text-pretty text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  );
}

export default EmptyState;
