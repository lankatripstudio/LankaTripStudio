import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Suspense } from "react";
import { SITE_URL } from "@/lib/publicSite";

const editorialSerif = Fraunces({
  subsets: ["latin"],
  variable: "--font-editorial",
  weight: ["600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
});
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
      </body>
    </html>
  );
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Lanka Trip Studio | Plan Your Sri Lanka Trip",
  description:
    "Plan your Sri Lanka trip with personalized itineraries based on your interests. Explore destinations, cultural experiences, wildlife and beautiful beaches.",
  icons: {
    icon: "/images/logo.jpeg",
    apple: "/images/logo.jpeg",
  },
};
