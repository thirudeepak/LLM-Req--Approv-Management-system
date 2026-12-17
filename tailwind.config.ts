import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/frontend/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      colors: {
        canvas: "#FFFFFF",
        surface: "#F7F7F7",
        sidebar: "#FAFAFA",
        ink: {
          DEFAULT: "#171717",
          muted: "#737373",
          subtle: "#A3A3A3",
        },
        line: {
          DEFAULT: "#E5E5E5",
          strong: "#D4D4D4",
        },
        hover: "#EEEEEE",
      },
    },
  },
  plugins: [],
};

export default config;
