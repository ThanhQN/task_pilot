import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Task Pilot",
  description:
    "A lightweight productivity system for tasks, goals, standalone reflections, and a separate hierarchical learning map.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
