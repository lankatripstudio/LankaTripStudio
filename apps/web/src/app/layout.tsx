import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lanka Trip Studio | Plan Your Sri Lanka Trip",
  description:
    "Stays, food, adventures, shows and transport in one plan. From first idea to voucher.",
};

<<<<<<< Updated upstream
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#d8e3e2] text-[#123A4A]">
        <Navbar />
        <main className="flex-1">{children}</main>
=======

import { Suspense } from "react";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${editorialSerif.variable} ${plusJakarta.variable} min-h-screen bg-[#d8e3e2] text-[#123a4a] antialiased`}
      >
        <AuthProvider>
          <Suspense fallback={<div className="h-16 bg-[#0c0f12]" />}>
            <Navbar />
          </Suspense>
          {children}
        </AuthProvider>
>>>>>>> Stashed changes
      </body>
    </html>
  );
}