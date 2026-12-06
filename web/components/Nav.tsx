"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { useUser } from "./Providers";
import { VoiceToggle } from "./Voice";

const icon = (d: string) => <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const tabs: { href: string; label: string; icon: ReactNode }[] = [
  { href: "/shop", label: "Shop", icon: icon("M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2") },
  { href: "/trade", label: "Trade", icon: icon("M4 8h14l-3-3M20 16H6l3 3") },
  { href: "/friend", label: "Friend", icon: icon("M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20a7.5 7.5 0 0115 0") },
  { href: "/history", label: "History", icon: icon("M12 7v5l3 2M21 12a9 9 0 11-3-6.7M21 4v4h-4") },
];

// Page changes cross-fade with the View Transitions API where it exists. The transition ends when the new route has rendered.
function useGo() {
  const router = useRouter();
  const path = usePathname();
  const done = useRef<(() => void) | null>(null);
  useEffect(() => { done.current?.(); done.current = null; }, [path]);
  return (href: string) => (e: MouseEvent) => {
    const start = (document as Document & { startViewTransition?: (cb: () => Promise<void>) => unknown }).startViewTransition?.bind(document);
    if (!start || href === path || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    start(() => new Promise<void>((res) => { done.current = res; router.push(href); setTimeout(res, 700); }));
  };
}

export function Nav() {
  const path = usePathname();
  const { name } = useUser();
  const go = useGo();
  const on = (href: string) => path.startsWith(href);
  return (
    <>
      <header className="sticky top-0 z-20 bg-ink/95">
        <div className="mx-auto flex h-14 max-w-xl items-center gap-4 px-5">
          <Link href="/" onClick={go("/")} className="text-[17px] font-semibold tracking-tight">Second<span className="text-accent">Thought</span></Link>
          <nav className="ml-4 hidden gap-5 text-sm sm:flex" aria-label="Main">
            {tabs.map((t) => <Link key={t.href} href={t.href} onClick={go(t.href)} className={on(t.href) ? "text-white" : "text-muted hover:text-white"}>{t.label}</Link>)}
          </nav>
          <span className="ml-auto flex items-center gap-2">
            <VoiceToggle />
            <Link href="/judge" onClick={go("/judge")} className={`text-sm ${on("/judge") ? "text-white" : "text-muted hover:text-white"}`}>Tour</Link>
            <Link href="/" onClick={go("/")} title="Change account" className="mono max-w-[9.5rem] truncate rounded-full bg-white/5 px-3 py-1.5 text-xs text-muted hover:text-white">{name ? name.split(".")[0] : "no account"}</Link>
          </span>
        </div>
      </header>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] sm:hidden">
        <ul className="mx-auto grid max-w-xl grid-cols-4">
          {tabs.map((t) => (
            <li key={t.href}>
              <Link href={t.href} onClick={go(t.href)} aria-current={on(t.href) ? "page" : undefined} className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${on(t.href) ? "text-accent" : "text-muted"}`}>
                {t.icon}{t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
