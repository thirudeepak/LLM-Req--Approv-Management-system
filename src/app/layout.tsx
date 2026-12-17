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
      <body className="min-h-screen bg-[#FFFFFF] font-sans text-[#171717]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
