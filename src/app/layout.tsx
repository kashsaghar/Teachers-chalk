import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans, Caveat } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppFloat } from "@/components/layout/WhatsAppFloat";
import { getSiteSettings } from "@/lib/cms/siteSettings";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

const dmSans = DM_Sans({
  variable: "--font-dmsans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["800"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${settings.name} | Online Tuition for O Level, A Level, IGCSE & Edexcel`,
      template: `%s | ${settings.name}`,
    },
    description: settings.tagline,
    openGraph: {
      type: "website",
      siteName: settings.name,
      title: `${settings.name} | Online Tuition for O Level, A Level, IGCSE & Edexcel`,
      description: settings.tagline,
    },
    twitter: {
      card: "summary_large_image",
      title: `${settings.name} | Online Tuition for O Level, A Level, IGCSE & Edexcel`,
      description: settings.tagline,
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const settings = await getSiteSettings();
  const educationalOrgJsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: settings.name,
    description: settings.tagline,
    url: siteUrl,
    telephone: settings.phone,
    sameAs: [settings.youtubeUrl, settings.instagramUrl].filter(Boolean),
  };

  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${bricolage.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(educationalOrgJsonLd) }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink"
        >
          Skip to main content
        </a>
        <Header settings={settings} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer settings={settings} />
        <WhatsAppFloat />
        <Analytics />
      </body>
    </html>
  );
}
