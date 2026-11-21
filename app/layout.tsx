import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Footer, Header } from '@/components/site'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://diarytv.ng'),
  title: { default: 'DIARY TV — Your World. Your Stories. Your Diary.', template: '%s | DIARY TV' },
  description: 'Discover events, entertainment, stories and experiences worth sharing with DIARY TV, a Nigerian digital media and events platform.',
  applicationName: 'DIARY TV',
  openGraph: { type: 'website', locale: 'en_NG', siteName: 'DIARY TV', title: 'DIARY TV — Your World. Your Stories. Your Diary.', description: 'Discover events, entertainment, stories and experiences worth sharing.' },
  twitter: { card: 'summary_large_image', title: 'DIARY TV — Your World. Your Stories. Your Diary.', description: 'Discover events, entertainment, stories and experiences worth sharing.' },
  generator: 'Next.js',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#542078',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Header />
        {children}
        <Footer />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
