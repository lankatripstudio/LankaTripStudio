import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";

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

export const metadata: Metadata = {
  title: "Lanka Trip Studio — Curated Sri Lanka Itineraries & Bookings",
  description:
    "Plan, customize, and book verified Sri Lanka stays, safaris, scenic trains, and local experiences.",
};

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
          <Navbar />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}