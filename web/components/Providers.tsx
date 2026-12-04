"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { wagmiConfig } from "@/lib/wagmi";

interface UserCtx { name: string | null; setName: (n: string | null) => void; ready: boolean }
const Ctx = createContext<UserCtx>({ name: null, setName: () => {}, ready: false });
export const useUser = () => useContext(Ctx);

const KEY = "st.user";

export function Providers({ children }: { children: ReactNode }) {
  const [qc] = useState(() => new QueryClient());
  const [name, setNameState] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setNameState(localStorage.getItem(KEY)); } catch { /* storage may be blocked */ }
    setReady(true);
  }, []);

  const setName = useCallback((n: string | null) => {
    setNameState(n);
    try { if (n) localStorage.setItem(KEY, n); else localStorage.removeItem(KEY); } catch { /* ignore */ }
  }, []);

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={qc}>
        <Ctx.Provider value={{ name, setName, ready }}>{children}</Ctx.Provider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
