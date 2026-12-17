import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  icon,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="stagger flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-2.5 inline-flex items-center gap-2 text-[12px] font-medium text-primary-300">
            {icon ? (
              <span className="flex h-5 w-5 items-center justify-center rounded-md border border-primary-500/25 bg-primary-500/10">
                {icon}
              </span>
            ) : (
              <span className="h-1.5 w-1.5 rounded-full bg-primary-400" />
            )}
            <span>{eyebrow}</span>
          </div>
        )}
        <h1 className="text-balance text-[27px] font-bold tracking-[-0.02em] text-foreground sm:text-[33px]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-xl text-pretty text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export default PageHeader;
