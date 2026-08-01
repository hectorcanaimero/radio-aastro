import preset from "@radio/config/tailwind.preset";

/** @type {import('tailwindcss').Config} */
export default {
  presets: [preset],
  content: [
    "./src/**/*.{astro,html,ts,tsx,js,jsx,md,mdx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
};
