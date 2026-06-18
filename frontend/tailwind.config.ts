import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', '"Hanken Grotesk"', "sans-serif"],
        sans: ['"Hanken Grotesk"', "system-ui", "sans-serif"]
      },
      fontWeight: {
        "400": "400",
        "500": "500",
        "600": "600",
        "700": "700",
        "800": "800"
      },
      colors: {
        // Celestial Atlas palette
        deep: "#060a15",
        navy: { 900: "#0a1124", 800: "#0e1a33", 700: "#13233f" },
        accent: "#5eead4",
        accent2: "#7c9cff",
        gold: "#e8c477",
        muted: "#9fb0c9",
        faint: "#6b7a96",
        // legacy (kept so older references don't break)
        ink: "#101820",
        paper: "#f8f4ee",
        coral: "#e85d4f",
        skyglass: "#8ecae6",
        moss: "#406343"
      },
      boxShadow: {
        soft: "0 18px 50px rgba(16,24,32,0.12)",
        glass: "0 24px 70px rgba(2,6,18,0.55)"
      },
      borderRadius: {
        "4xl": "2rem"
      }
    }
  },
  plugins: []
};

export default config;
