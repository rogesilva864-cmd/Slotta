import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { BrandBar } from '@/components/brand-bar';
import { PwaRegister } from '@/components/pwa-register';

const sans = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: 'Slotta — Agende. Confirme. Organize.',
  description: 'Agendamento online com confirmação e lembretes por WhatsApp para o seu negócio.',
  applicationName: 'Slotta',
  manifest: '/manifest.webmanifest',
  icons: [
    { rel: 'icon', url: '/logo-agenda.jpeg' },
    { rel: 'apple-touch-icon', url: '/logo-agenda.jpeg' },
  ],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#050d1a',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body className={sans.variable}>
        <PwaRegister />
        <div className="app-shell">
          <BrandBar />
          {children}
        </div>
      </body>
    </html>
  );
}
