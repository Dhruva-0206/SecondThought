export function Thinking() {
  return (
    <div className="card flex items-center gap-3" role="status">
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-emerald-400" style={{ animationDelay: `${i * 150}ms` }} />
        ))}
      </span>
      <span className="text-sm text-slate-300">Your agents are discussing…</span>
    </div>
  );
}
