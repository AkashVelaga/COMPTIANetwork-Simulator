import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CompTIA Network+ Master Simulator",
  description: "AI-powered CompTIA Network+ N10-009 exam simulator."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
