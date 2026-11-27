import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Singleton | AI-Powered Stock Tracker",
    template: "%s | Singleton",
  },
  description:
    "Track live equities, manage watchlists, automate price alerts, and receive AI-powered market digests.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
