import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "SecondThought",
  description: "Every agent project protects you from your agent. We protect you from yourself.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a0e16" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <Providers>
          <Nav />
          <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
          <footer className="mx-auto max-w-3xl px-4 pb-10 pt-4 text-center text-xs text-muted">
            Simulated shop, real money movement on Hedera testnet + Sepolia
          </footer>
        </Providers>
      </body>
    </html>
  );
}
