import type { Metadata } from "next";
import { ToastProvider } from "@/frontend/contexts/ToastContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "RequestFlow — Request Management & Approval System",
  description:
    "Enterprise request lifecycle, role-based approval workflow, and AI-assisted structured extraction.",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Wix+Madefor+Display:wght@600;700&family=Instrument+Sans:wght@400;500;600&family=Red+Hat+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-light-surface font-sans text-light-on-surface antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
