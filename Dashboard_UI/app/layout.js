import { Fraunces, Plus_Jakarta_Sans, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import N8nChat from "@/components/N8nChat";
import { CartProvider } from "@/context/CartContext";
import { GoogleTagManager } from '@next/third-parties/google';
import GTMDebugPanel from "@/components/GTMDebugPanel";
import GtmGuards from "@/components/GtmGuards";
import ProgressBarProvider from "@/components/ProgressBarProvider";

import GTMPageView from "@/components/GTMPageView";
import { Suspense } from 'react';

const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-bengali",
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://amairafruits.com';
const FB_VERIFICATION = process.env.NEXT_PUBLIC_FB_DOMAIN_VERIFICATION || '';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Amaira Fruits | Premium Handpicked Fruits in Bangladesh",
    template: "%s | Amaira Fruits",
  },
  description: "Amaira Fruits is an Agritech fresh fruit chain delivering chemical-free, orchard-fresh mangoes and seasonal fruits directly from North Bengal to your doorstep in Bangladesh.",
  keywords: "fruits, fresh fruits, organic fruits, mango, bd fruits, online fruits shop, dhaka delivery, rajshahi mango, chapainawabganj mango",
  openGraph: {
    type: 'website',
    locale: 'en_BD',
    url: SITE_URL,
    siteName: 'Amaira Fruits',
    title: 'Amaira Fruits | Premium Handpicked Fruits in Bangladesh',
    description: 'Chemical-free, orchard-fresh mangoes and seasonal fruits delivered from North Bengal to your doorstep.',
    images: [{ url: '/assets/hero-orchard.jpg', width: 1200, height: 630, alt: 'Amaira Fruits Fresh Orchard Harvest' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Amaira Fruits | Premium Handpicked Fruits in Bangladesh',
    description: 'Chemical-free, orchard-fresh mangoes and seasonal fruits delivered across Bangladesh.',
    images: ['/assets/hero-orchard.jpg'],
  },
  icons: {
    icon: '/icon.png',
    shortcut: '/icon.png',
    apple: '/icon.png',
  },
  ...(FB_VERIFICATION ? { other: { 'facebook-domain-verification': FB_VERIFICATION } } : {}),
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Amaira Fruits',
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+8801740414134',
    contactType: 'customer service',
    areaServed: 'BD',
    availableLanguage: ['English', 'Bengali'],
  },
  sameAs: [
    'https://www.facebook.com/amairafruits',
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${fraunces.variable} ${hindSiliguri.variable}`}>
      <GoogleTagManager gtmId="GTM-W78QPBC3" />
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <Suspense fallback={null}>
          <GTMPageView />
        </Suspense>
        <ProgressBarProvider>
          <CartProvider>
            <Navbar />
          <main style={{ flex: 1 }}>
            {children}
          </main>
          <Footer />
          <N8nChat />
          {/* Floating WhatsApp Support Icon */}
          <a 
            href="https://wa.me/8801740414134?text=Hello%20Amaira%20Fruits!%20I'd%20like%20to%20know%20more%20about%20your%20products." 
            className="floating-whatsapp"
            target="_blank"
            rel="noopener noreferrer"
            title="Chat on WhatsApp"
          >
            💬
          </a>
          <GTMDebugPanel />
          <GtmGuards />
        </CartProvider>
        </ProgressBarProvider>
      </body>
    </html>
  );
}
