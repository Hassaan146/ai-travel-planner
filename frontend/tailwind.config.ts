import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#101820",
        paper: "#f8f4ee",
        coral: "#e85d4f",
        skyglass: "#8ecae6",
        moss: "#406343"
      },
      boxShadow: {
        soft: "0 18px 50px rgba(16,24,32,0.12)"
      }
    }
  },
  plugins: []
};

export default config;

