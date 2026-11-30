import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        uc: {
          dark: "#111111",
          purple: "#6E44FF",
          accent: "#00C896",
          slate: "#1E1E24",
          gray: "#F5F5F7",
        },
      },
    },
  },
  plugins: [],
};
export default config;
