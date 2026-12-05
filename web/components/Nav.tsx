"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "./Providers";
import { VoiceToggle } from "./Voice";

const links = [
  { href: "/", label: "Setup" },
  { href: "/shop", label: "Shop" },
  { href: "/trade", label: "Trade" },
  { href: "/friend", label: "Friend" },
  { href: "/history", label: "History" },
];

export function Nav() {
  const path = usePathname();
  const { name } = useUser();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-ink/90 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="text-base font-bold tracking-tight">
          Second<span className="text-emerald-400">Thought</span>
        </Link>
        <span className="ml-auto"><VoiceToggle /></span>
        <Link href="/" title="Change account" className="max-w-[55%] truncate rounded-full border border-line px-3 py-1 text-xs text-muted hover:text-white">
          {name ?? "no account yet"}
        </Link>
      </div>
      <nav className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-3 pb-2">
        {links.map((l) => {
          const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${active ? "bg-white/10 text-white" : "text-muted hover:text-white"}`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
