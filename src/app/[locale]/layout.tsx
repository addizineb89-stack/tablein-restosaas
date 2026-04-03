import type { Metadata } from "next";
import { Inter, Noto_Kufi_Arabic } from "next/font/google";
import "../globals.css";
import {NextIntlClientProvider} from 'next-intl';
import {getMessages} from 'next-intl/server';
import {routing} from '@/i18n/routing';
import {notFound} from 'next/navigation';
import WhatsAppSupport from '@/components/WhatsAppSupport';
import PWABanner from '@/components/PWABanner';

const inter = Inter({ subsets: ["latin"], variable: '--font-inter' });
const notoKufiArabic = Noto_Kufi_Arabic({ subsets: ["arabic"], variable: '--font-noto-arabic' });

export const metadata: Metadata = {
  title: "RestoSaaS — La plateforme digitale des restaurants marocains",
  description: "Créez votre page restaurant, générez votre QR code et recevez des commandes en ligne en 5 minutes.",
  manifest: "/manifest.json",
  themeColor: "#f97316",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "RestoSaaS",
  },
  openGraph: {
    title: "RestoSaaS",
    description: "La plateforme digitale des restaurants marocains",
    type: "website",
  },
};

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  const messages = await getMessages();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir}>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="RestoSaaS" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className={`${inter.variable} ${notoKufiArabic.variable} bg-zinc-950 text-white antialiased min-h-screen font-sans`}>
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
        <WhatsAppSupport />
        <PWABanner />
      </body>
    </html>
  );
}
