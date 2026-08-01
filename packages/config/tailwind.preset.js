/**
 * Shared Tailwind preset for all apps in the monorepo.
 * Design tokens live here so every client instance stays consistent
 * while individual apps can override specific colors via their own config.
 */

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1rem",
        sm: "1.5rem",
        lg: "2rem",
      },
      screens: {
        sm: "640px",
        md: "768px",
        lg: "1024px",
        xl: "1200px",
        "2xl": "1360px",
      },
    },
    extend: {
      colors: {
        brand: {
          50: "#fff1f0",
          100: "#ffe1de",
          200: "#ffc4bd",
          300: "#ff9a8e",
          400: "#ff6a5a",
          500: "#f43f2e",
          600: "#d92a1a",
          700: "#b52014",
          800: "#901a11",
          900: "#78180f",
          950: "#420a06",
        },
        surface: {
          50: "#f7f7f8",
          100: "#eeeef1",
          200: "#d8d9df",
          300: "#b5b7c2",
          400: "#8b8e9e",
          500: "#6d7080",
          600: "#565968",
          700: "#464853",
          800: "#2b2c34",
          900: "#181920",
          950: "#0b0c11",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        display: [
          "Poppins",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
      fontSize: {
        "display-2xl": ["4.5rem", { lineHeight: "1.05", letterSpacing: "-0.02em" }],
        "display-xl": ["3.5rem", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
        "display-lg": ["2.5rem", { lineHeight: "1.15", letterSpacing: "-0.01em" }],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
      boxShadow: {
        glow: "0 0 40px -8px rgba(244, 63, 46, 0.45)",
        card: "0 8px 24px -12px rgba(11, 12, 17, 0.5)",
      },
      transitionTimingFunction: {
        "out-quart": "cubic-bezier(0.25, 1, 0.5, 1)",
      },
    },
  },
  plugins: [],
};
