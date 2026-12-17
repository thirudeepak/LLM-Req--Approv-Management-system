import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/frontend/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Wix Madefor Display"', "system-ui", "sans-serif"],
        headline: ['"Wix Madefor Display"', "system-ui", "sans-serif"],
        sans: ['"Instrument Sans"', "system-ui", "-apple-system", "sans-serif"],
        title: ['"Instrument Sans"', "system-ui", "sans-serif"],
        body: ['"Instrument Sans"', "system-ui", "sans-serif"],
        label: ['"Instrument Sans"', "system-ui", "sans-serif"],
        mono: ['"Red Hat Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        "primary-40": "#B91C1C",
        "primary-90": "#FFDAD6",
        "primary-95": "#FFEDEA",
        "light-primary": "#93000B",
        "light-on-primary": "#FFFFFF",
        "light-primary-container": "#B91C1C",
        "light-on-primary-container": "#FFFFFF",
        "light-secondary": "#9F3F37",
        "light-on-secondary": "#FFFFFF",
        "light-secondary-container": "#FF897D",
        "light-on-secondary-container": "#76211C",
        "light-background": "#FBF8FF",
        "light-on-background": "#1A1B22",
        "light-surface": "#FBF8FF",
        "light-surface-dim": "#DAD9E3",
        "light-surface-bright": "#FFFFFF",
        "light-surface-container-lowest": "#FFFFFF",
        "light-surface-container-low": "#F4F2FD",
        "light-surface-container": "#EEEDF7",
        "light-surface-container-high": "#E8E7F1",
        "light-surface-container-highest": "#E3E1EC",
        "light-on-surface": "#1A1B22",
        "light-surface-variant": "#FFDAD6",
        "light-on-surface-variant": "#5B403D",
        "light-outline": "#8F6F6C",
        "light-outline-variant": "#E4BEB9",
        "light-inverse-surface": "#2F3038",
        "light-inverse-on-surface": "#F1EFFA",
      },
      transitionDuration: {
        "state-change": "120ms",
        "surface-enter": "200ms",
        "surface-exit": "150ms",
      },
    },
  },
  plugins: [],
};

export default config;
