import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { LiveBackground } from "@/components/LiveBackground";

export const metadata: Metadata = {
  title: "AI Travel Planner — a decision engine for travel",
  description:
    "Passport-aware, budget-aware AI travel recommendations. Ranked destination packages with honest confidence."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <LiveBackground />
          <div className="app-shell">{children}</div>
        </AuthProvider>
      </body>
    </html>
  );
}
