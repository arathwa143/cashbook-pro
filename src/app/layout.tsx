import "./globals.css";
import type { Metadata } from "next";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Cashbook Pro",
  description: "Multi-wallet cashbook & expense tracker with reports and exports.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={cn("min-h-screen bg-background text-foreground")}>
        {children}
      </body>
    </html>
  );
}
