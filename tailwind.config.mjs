import defaultTheme from "tailwindcss/defaultTheme";

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}",
  ],
  theme: {
    extend: {
      colors: {
        night: "var(--night)",
        panel: "var(--panel)",
        line: "var(--line)",
        ink: "var(--ink)",
        body: "var(--body)",
        mute: "var(--mute)",
        lantern: "var(--lantern)",
        aurora: "var(--aurora)",
      },
      fontFamily: {
        sans: ['"Mona Sans"', ...defaultTheme.fontFamily.sans],
        pixel: ['"Pixelify Sans"', ...defaultTheme.fontFamily.sans],
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
