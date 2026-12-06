import type { Config } from "tailwindcss";

// One accent. Surfaces step up in lightness instead of using borders and colour.
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { ink: "#0b0d10", card: "#12161b", line: "#1f252d", muted: "#8a94a3", accent: "#34d399" },
      fontFamily: { mono: ['ui-monospace', '"SF Mono"', '"Cascadia Mono"', "Consolas", "monospace"] },
    },
  },
  plugins: [],
} satisfies Config;
