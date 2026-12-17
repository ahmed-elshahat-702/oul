import * as React from "react";

const controlBase =
  "w-full rounded-xl border border-border/70 bg-input/80 px-3.5 py-3 text-sm text-foreground placeholder:text-subtle-foreground/80 transition-all duration-200 ease-apple hover:border-border-strong focus:border-primary-500/60 focus:outline-none focus:ring-2 focus:ring-ring/40 disabled:opacity-40";

export const Label = ({
  className = "",
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label
    className={`mb-2 block text-[12px] font-medium text-foreground/85 ${className}`}
    {...props}
  />
);

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className = "", ...props }, ref) => (
  <input ref={ref} className={`${controlBase} ${className}`} {...props} />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className = "", ...props }, ref) => (
  <textarea
    ref={ref}
    className={`${controlBase} resize-none leading-relaxed ${className}`}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className = "", children, ...props }, ref) => (
  <select
    ref={ref}
    className={`${controlBase} cursor-pointer appearance-none ${className}`}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
