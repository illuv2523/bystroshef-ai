import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { JetBrains_Mono, Manrope } from 'next/font/google';
import { AppProviders } from '@/components/providers/ThemeProvider';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://bystroshef.example.com';

export const metadata: Metadata = {
  title: 'БыстроШеф AI — Быстрые рецепты за 5–25 минут и AI Support Agent',
  description:
    'Подбор рецептов на скорую руку по продуктам и фото холодильника на базе нативного Gemini Interactions API (3.5 Flash-Lite, 3.6 Flash, 3.8 Flash) с безопасным BYOK-подключением AQ.-ключей.',
  metadataBase: new URL(APP_URL),
  openGraph: {
    title: 'БыстроШеф AI — Быстрые рецепты и AI Support Agent',
    description:
      'Вкусные блюда за 5–25 минут, встроенные таймеры, умный су-шеф и нулевое хранение ключей AQ. на сервере.',
    type: 'website',
    locale: 'ru_RU',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const hdrs = await headers();
  const nonce = hdrs.get('x-nonce') || undefined;

  const webAppJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'БыстроШеф AI',
    url: APP_URL,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Web',
    inLanguage: 'ru',
    description:
      'AI Support Agent и генератор быстрых рецептов за 5–25 минут с поддержкой моделей Gemini 3.5 Flash-Lite, 3.6 Flash и 3.8 Flash по модели BYOK (Zero-Persistence).',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'RUB',
    },
  };

  return (
    <html
      lang="ru"
      suppressHydrationWarning
      className={`${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen font-sans">
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppJsonLd) }}
        />
        <AppProviders nonce={nonce}>{children}</AppProviders>
      </body>
    </html>
  );
}
