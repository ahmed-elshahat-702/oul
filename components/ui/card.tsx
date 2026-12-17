import * as React from "react";

export function Card({
  className = "",
  glass = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { glass?: boolean }) {
  return (
    <div
      className={`relative rounded-2xl border border-border/70 shadow-oul-sm ${
        glass ? "oul-glass" : "bg-card"
      } ${className}`}
      {...props}
    />
  );
}

export function CardHairline() {
  return (
    <div
      className="oul-hairline absolute top-0 inset-x-0 h-px"
      aria-hidden="true"
    />
  );
}

export function CardHeader({
  className = "",
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`flex flex-col gap-1 p-5 pb-0 sm:p-6 sm:pb-0 ${className}`}
      {...props}
    />
  );
}

export function CardEyebrow({
  className = "",
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={`text-[12px] font-semibold text-primary-300 ${className}`}
      {...props}
    />
  );
}

export function CardTitle({
  className = "",
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={`text-base font-semibold tracking-tight text-foreground sm:text-lg ${className}`}
      {...props}
    />
  );
}

export function CardDescription({
  className = "",
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={`text-sm leading-relaxed text-muted-foreground ${className}`}
      {...props}
    />
  );
}

export function CardContent({
  className = "",
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`p-5 sm:p-6 ${className}`} {...props} />;
}

export function CardFooter({
  className = "",
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`flex items-center gap-2 border-t border-border/60 p-5 pt-4 sm:p-6 sm:pt-4 ${className}`}
      {...props}
    />
  );
}
