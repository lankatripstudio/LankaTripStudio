import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Suspense } from "react";
import { SITE_URL } from "@/lib/publicSite";
import { SUPPORT_EMAIL } from "@/lib/publicSite";
import { PublicChrome } from "@/components/PublicChrome";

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
      <body id="page-top"
        className={`${editorialSerif.variable} ${plusJakarta.variable} min-h-screen bg-[#d8e3e2] text-[#123a4a] antialiased`}
      >
        <AuthProvider>
          <Suspense fallback={<div className="h-16 bg-[#0c0f12]" />}>
            <Navbar />
          </Suspense>
          {children}
          <Suspense fallback={null}><PublicChrome email={SUPPORT_EMAIL} /></Suspense>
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
  openGraph: {
    siteName: "Lanka Trip Studio",
    type: "website",
    images: [{ url: "/images/hero-sigiriya.jpg", alt: "Sri Lankan travel scenery" }],
  },
  twitter: { card: "summary_large_image", images: ["/images/hero-sigiriya.jpg"] },
};
