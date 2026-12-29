import type { Metadata, Viewport } from "next";
import "./globals.css";
import { brandConfig } from "@/config/brand";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { InstallAppPrompt } from "@/components/pwa/InstallAppPrompt";
import { AppSplashScreen } from "@/components/pwa/AppSplashScreen";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { RexAiConcierge } from "@/components/ai/RexAiConcierge";

export const metadata: Metadata = {
  title: `${brandConfig.name} — ${brandConfig.tagline}`,
  description: brandConfig.tagline,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: brandConfig.shortName,
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f8f9fa] text-slate-900 pb-14 lg:pb-0">
        <LanguageProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileBottomNav />
          <InstallAppPrompt />
          <AppSplashScreen />
          <NotificationBell />
          <RexAiConcierge />
        </LanguageProvider>
      </body>
    </html>
  );
}
