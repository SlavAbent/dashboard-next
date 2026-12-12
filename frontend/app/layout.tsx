import '../shared/styles/global.css';

import { cn } from '@lib/cn';
import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { ReactNode } from 'react';

import Providers from '@/app/_providers';
import { PwaRegistration } from '@/app/pwaRegistration';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Dashboard-next',
  description: 'Dashboard-next pet',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Dashboard',
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#111827' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="device"
      className={cn(geistSans.variable)}
      suppressHydrationWarning>
      <head>
        <title>Dashboard - next</title>
      </head>
      <body className="antialiased">
        <Providers>
          <PwaRegistration />
          {children}
        </Providers>
      </body>
    </html>
  );
}
