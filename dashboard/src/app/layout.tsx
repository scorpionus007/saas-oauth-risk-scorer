import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SaaS OAuth Risk Scorer",
  description: "Score every OAuth app connected to your Google Workspace and GitHub by real permission risk",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
