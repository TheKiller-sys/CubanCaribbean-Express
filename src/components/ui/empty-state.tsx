import * as React from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-silver-300 bg-silver-50/50 px-6 py-14 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-silver-500 shadow-xs ring-1 ring-silver-200">
          {icon}
        </div>
      )}
      <p className="text-[0.9375rem] font-semibold text-navy-900">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-[0.8125rem] text-silver-600">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  trend,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  trend?: { value: string; positive?: boolean };
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-silver-200 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.75rem] font-medium uppercase tracking-[0.1em] text-silver-600">{label}</p>
        {icon && <span className="text-silver-400">{icon}</span>}
      </div>
      <p className="mt-2 font-display text-[1.75rem] font-semibold leading-none tracking-tight text-navy-900">
        {value}
      </p>
      <div className="mt-2 flex items-center gap-2">
        {trend && (
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[0.6875rem] font-semibold",
              trend.positive ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
            )}
          >
            {trend.value}
          </span>
        )}
        {hint && <span className="text-[0.75rem] text-silver-500">{hint}</span>}
      </div>
    </div>
  );
}
