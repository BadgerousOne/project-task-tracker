import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "#0b0d12",
          elev: "#131720",
          hi: "#1a1f2b",
        },
        border: {
          DEFAULT: "#252b38",
          hi: "#323a4b",
        },
        text: {
          DEFAULT: "#e6e8ee",
          muted: "#8a93a6",
          dim: "#5a6278",
        },
        accent: {
          DEFAULT: "#6366f1",
          hi: "#818cf8",
        },
      },
    },
  },
  plugins: [],
};

export default config;
