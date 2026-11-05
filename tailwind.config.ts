import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F3F5F4",
        ink: "#1A2422",
        muted: "#5D6B67",
        line: "#DDE3E1",
        danger: "#B4372A",
        brand: { DEFAULT: "#0F5E50", dark: "#0B4A3F", soft: "#E3F0EC" },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
