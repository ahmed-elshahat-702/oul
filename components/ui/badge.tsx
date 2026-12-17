import * as React from "react";

type Variant =
  | "neutral"
  | "primary"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info";

const variants: Record<Variant, string> = {
  neutral: "bg-muted text-muted-foreground border-border/70",
  primary: "bg-primary-500/10 text-primary-300 border-primary-500/25",
  accent: "bg-accent-400/10 text-accent-300 border-accent-400/25",
  success: "bg-success/10 text-success border-success/25",
  warning: "bg-warning/10 text-warning border-warning/25",
  danger: "bg-destructive/10 text-destructive border-destructive/25",
  info: "bg-info/10 text-info border-info/25",
};

export function Badge({
  variant = "neutral",
  className = "",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold leading-[1.5] ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export default Badge;
