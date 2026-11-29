import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Footer, Header } from '@/components/site'
import { getPublicSiteImages } from '@/lib/api'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://diarytv.ng'),
  title: { default: 'DIARY TV — Campus WhatsApp TV for Lafia', template: '%s | DIARY TV' },
  description: 'DIARY TV is a campus WhatsApp TV sharing student stories, campus news, entertainment and events in Lafia, Nigeria.',
  applicationName: 'DIARY TV',
  openGraph: { type: 'website', locale: 'en_NG', siteName: 'DIARY TV', title: 'DIARY TV — Campus WhatsApp TV for Lafia', description: 'Student stories, campus news, entertainment and events from Lafia, Nigeria.', images: ['/apple-icon.png'] },
  twitter: { card: 'summary_large_image', title: 'DIARY TV — Campus WhatsApp TV for Lafia', description: 'Student stories, campus news, entertainment and events from Lafia, Nigeria.', images: ['/apple-icon.png'] },
  generator: 'Next.js',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

export const revalidate = 60

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#160e0b',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const siteImages = await getPublicSiteImages()

  return (
    <html lang="en">
      <body className="antialiased">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Header logo={siteImages['global.logo']} />
        {children}
        <Footer />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
