import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1.25rem", sm: "1.5rem", lg: "2rem", "2xl": "2.5rem" },
      screens: { "2xl": "1360px" },
    },
    extend: {
      colors: {
        navy: {
          50: "#eef1f8",
          100: "#d6ddec",
          200: "#aebbd9",
          300: "#7f92bf",
          400: "#54689b",
          500: "#38497a",
          600: "#26345c",
          700: "#182343",
          800: "#0e1730",
          900: "#080f22",
          950: "#050a18",
        },
        electric: {
          50: "#eaf4ff",
          100: "#d0e7ff",
          200: "#a6d1ff",
          300: "#6fb2ff",
          400: "#3d8dff",
          500: "#1565ff",
          600: "#0a4bdb",
          700: "#0a3cad",
          800: "#0d3387",
          900: "#102c6b",
        },
        cyan: {
          50: "#e6feff",
          100: "#c8fbff",
          200: "#97f4fc",
          300: "#4ce7f5",
          400: "#1fd2e6",
          500: "#05b4c9",
          600: "#0790a4",
          700: "#0d7285",
          800: "#145c6c",
          900: "#154c5b",
        },
        emerald: {
          50: "#e8fbf1",
          100: "#c6f5dd",
          200: "#91eabf",
          300: "#53d89c",
          400: "#24bf7c",
          500: "#0fa265",
          600: "#0a8154",
          700: "#096745",
          800: "#0a5138",
          900: "#09422f",
        },
        silver: {
          50: "#f7f8fa",
          100: "#eef0f4",
          200: "#dfe3ea",
          300: "#c8ced9",
          400: "#a3acbd",
          500: "#7f8a9e",
          600: "#626c80",
          700: "#4e5666",
          800: "#3c4251",
          900: "#2b303b",
        },
        gold: {
          100: "#f8eecb",
          200: "#f0dda2",
          300: "#e6c674",
          400: "#d9ab46",
          500: "#c8912c",
          600: "#a8741f",
          700: "#85581c",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "display-xl": ["clamp(2.75rem, 6vw, 5.5rem)", { lineHeight: "1.02", letterSpacing: "-0.03em" }],
        "display-lg": ["clamp(2.25rem, 4.4vw, 3.75rem)", { lineHeight: "1.06", letterSpacing: "-0.025em" }],
        "display-md": ["clamp(1.75rem, 3vw, 2.75rem)", { lineHeight: "1.12", letterSpacing: "-0.02em" }],
        "display-sm": ["clamp(1.375rem, 2.2vw, 1.875rem)", { lineHeight: "1.2", letterSpacing: "-0.015em" }],
      },
      borderRadius: {
        xs: "4px",
        sm: "6px",
        md: "10px",
        lg: "14px",
        xl: "20px",
        "2xl": "28px",
        "3xl": "36px",
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgb(8 15 34 / 0.06)",
        sm: "0 2px 6px -1px rgb(8 15 34 / 0.08), 0 1px 2px rgb(8 15 34 / 0.04)",
        md: "0 8px 24px -8px rgb(8 15 34 / 0.16), 0 2px 6px -2px rgb(8 15 34 / 0.08)",
        lg: "0 24px 48px -16px rgb(8 15 34 / 0.22), 0 8px 16px -8px rgb(8 15 34 / 0.10)",
        xl: "0 40px 80px -24px rgb(8 15 34 / 0.30), 0 12px 24px -12px rgb(8 15 34 / 0.14)",
        glow: "0 0 0 1px rgb(21 101 255 / 0.24), 0 18px 60px -12px rgb(21 101 255 / 0.45)",
        inset: "inset 0 1px 0 0 rgb(255 255 255 / 0.08)",
      },
      backgroundImage: {
        "grid-fine":
          "linear-gradient(to right, rgb(255 255 255 / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.05) 1px, transparent 1px)",
        "grid-light":
          "linear-gradient(to right, rgb(8 15 34 / 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgb(8 15 34 / 0.055) 1px, transparent 1px)",
        "hero-radial":
          "radial-gradient(ellipse 80% 60% at 50% -10%, rgb(21 101 255 / 0.32), transparent 60%), radial-gradient(ellipse 60% 50% at 85% 15%, rgb(5 180 201 / 0.18), transparent 55%), radial-gradient(ellipse 50% 40% at 10% 90%, rgb(15 162 101 / 0.14), transparent 60%)",
        "gold-line":
          "linear-gradient(90deg, transparent, rgb(217 171 70 / 0.55), transparent)",
      },
      backgroundSize: {
        grid: "56px 56px",
        "grid-sm": "28px 28px",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(14px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.9)", opacity: "0.7" },
          "70%": { transform: "scale(1.6)", opacity: "0" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s cubic-bezier(0.22,1,0.36,1) both",
        shimmer: "shimmer 1.8s infinite",
        "pulse-ring": "pulse-ring 2.4s cubic-bezier(0.22,1,0.36,1) infinite",
        marquee: "marquee 40s linear infinite",
      },
      transitionTimingFunction: {
        premium: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
