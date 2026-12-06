"use client";
import { useScrollIntoView } from "./Thinking";

export function ErrorCard({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const ref = useScrollIntoView<HTMLDivElement>("center");
  return (
    <div ref={ref} role="alert" className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-white pl-4 text-sm text-slate-200">
      <span>{message}</span>
      {onRetry && <button className="btn-ghost min-h-9 px-4 py-1.5 text-xs" onClick={onRetry}>Retry</button>}
    </div>
  );
}
