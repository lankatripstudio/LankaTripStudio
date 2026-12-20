import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/lib/i18n";
import { BootMarker } from "@/components/site/BootMarker";
import { Toaster } from "@/components/ui/Toast";
import { getSiteConfig } from "@/lib/travel";

// Marks the page so scroll-reveal styles only apply when JavaScript is running.
const REVEAL_READY = "document.documentElement.classList.add('js-reveal')";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: REVEAL_READY }} />
        <link rel="preload" href="/fonts/poppins-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/poppins-latin-600-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/poppins-latin-700-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/kaushan-script-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen">
        <SiteText>
          <AuthProvider>{children}</AuthProvider>
        </SiteText>
        <Toaster />
        <BootMarker />
      </body>
    </html>
  );
}

/** Website text edited in admin → Website text (cached for a few minutes). */
async function SiteText({ children }: { children: React.ReactNode }) {
  const { text } = await getSiteConfig();
  return <LanguageProvider overrides={text}>{children}</LanguageProvider>;
}

export const metadata: Metadata = {
  title: { default: "Lanka Trip Studio | Plan your Sri Lanka trip at your own pace", template: "%s | Lanka Trip Studio" },
  description:
    "Plan a calm, well-paced Sri Lanka trip around what you love: heritage, wildlife, beaches, tea country and food. Day-by-day routes, local agencies and places to book.",
  icons: { icon: "/images/logo.jpeg", apple: "/images/logo.jpeg" },
};

export const viewport: Viewport = { themeColor: "#135955", width: "device-width", initialScale: 1 };
