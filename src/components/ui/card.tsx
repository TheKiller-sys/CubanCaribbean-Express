import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
  as: Tag = "div",
}: {
  className?: string;
  children: React.ReactNode;
  as?: React.ElementType;
}) {
  return (
    <Tag
      className={cn(
        "rounded-xl border border-silver-200 bg-white shadow-xs transition-shadow duration-300",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 border-b border-silver-200 px-5 py-4", className)}>
      <div className="min-w-0">
        <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-navy-900">{title}</h3>
        {description && <p className="mt-0.5 text-[0.8125rem] text-silver-600">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardBody({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("px-5 py-4", className)}>{children}</div>;
}
