import * as React from "react";
import { cn } from "@/lib/utils";

const CONTROL =
  "w-full rounded-lg border border-silver-300 bg-white px-3.5 text-sm text-navy-900 shadow-xs transition-colors placeholder:text-silver-500 hover:border-silver-400 focus:border-electric-500 focus:outline-none focus:ring-4 focus:ring-electric-500/12 disabled:cursor-not-allowed disabled:bg-silver-50 aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:ring-red-500/12";

export function Label({
  children,
  htmlFor,
  required,
  className,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn("mb-1.5 block text-[0.8125rem] font-medium text-navy-800", className)}
    >
      {children}
      {required && <span className="ml-0.5 text-red-500">*</span>}
    </label>
  );
}

export function Hint({ children, error }: { children?: React.ReactNode; error?: string }) {
  if (error) return <p className="mt-1.5 text-[0.75rem] font-medium text-red-600">{error}</p>;
  if (!children) return null;
  return <p className="mt-1.5 text-[0.75rem] text-silver-600">{children}</p>;
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(CONTROL, "h-11", className)} {...props} />;
  },
);

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(CONTROL, "min-h-28 py-2.5", className)} {...props} />;
});

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        CONTROL,
        "h-11 cursor-pointer appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%3E%3Cpath%20fill%3D%22%23626c80%22%20d%3D%22M6%208%200%200h12z%22/%3E%3C/svg%3E')] bg-[length:10px] bg-[right_1rem_center] bg-no-repeat pr-9",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor} required={required}>
        {label}
      </Label>
      {children}
      <Hint error={error}>{hint}</Hint>
    </div>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: React.ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-2.5 text-[0.8125rem] text-silver-700", className)}>
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-silver-400 text-electric-600 focus:ring-electric-500"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
