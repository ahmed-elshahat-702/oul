import * as React from "react";

type Variant =
  | "primary"
  | "accent"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

type Size = "sm" | "md" | "lg" | "icon" | "icon-sm";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap select-none rounded-xl font-semibold transition-all duration-200 ease-apple active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary-600 text-white hover:bg-primary-500 shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_14px_36px_-18px_rgba(124,58,237,0.7)]",
  accent:
    "bg-accent-400 text-[#2a1700] hover:bg-accent-300 shadow-[0_1px_0_rgba(255,255,255,0.25)_inset]",
  secondary:
    "border border-border/70 bg-muted text-foreground hover:bg-elevated",
  outline:
    "border border-border bg-card/50 text-foreground hover:border-border-strong hover:bg-muted/60",
  ghost: "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
  danger: "bg-destructive text-white hover:bg-destructive/90",
};

const sizes: Record<Size, string> = {
  sm: "px-3.5 py-1.5 text-[13px]",
  md: "px-4 py-2.5 text-sm",
  lg: "px-5 py-3 text-[15px]",
  icon: "h-10 w-10",
  "icon-sm": "h-8 w-8 rounded-lg",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className = "", ...props }, ref) => (
    <button
      ref={ref}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  ),
);
Button.displayName = "Button";

export default Button;
