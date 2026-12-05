"use client";
import { useScrollIntoView } from "./Thinking";

export function ErrorCard({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const ref = useScrollIntoView<HTMLDivElement>("center");
  return (
    <div ref={ref} role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
      <span>{message}</span>
      {onRetry && <button className="btn-ghost px-3 py-1.5 text-xs" onClick={onRetry}>Retry</button>}
    </div>
  );
}
