import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ScrollTop } from "@/components/ScrollTop";
import { SiteSettingsProvider } from "@/components/SiteSettingsProvider";
import { getSiteSettings } from "@/lib/site-settings.server";
import { siteConfig } from "@/lib/site";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: settings.fullName,
      template: `%s | ${settings.shortName}`,
    },
    description: settings.description,
    keywords: [
      "LMS",
      "learning management system",
      "sekolah",
      "ujian online",
      "absensi guru",
      "template",
    ],
    openGraph: {
      siteName: settings.shortName,
      type: "website",
      locale: "id_ID",
      url: siteConfig.url,
      description: settings.description,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#013399",
  colorScheme: "light",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  return (
    <html lang="id" data-scroll-behavior="smooth" className={`${outfit.variable} ${inter.variable}`}>
      <body className="bg-white text-[#0f172a]">
        <SiteSettingsProvider initial={settings}>
          <Navbar />
          <main>{children}</main>
          <Footer />
          <ScrollTop />
        </SiteSettingsProvider>
      </body>
    </html>
  );
}
