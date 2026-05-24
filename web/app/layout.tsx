import type { Metadata } from 'next'
import { Inter, Merriweather, Noto_Sans_Arabic } from 'next/font/google'
import localFont from 'next/font/local'
import './globals.css'
import ClientProviders from '@/components/ClientProviders'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const merriweather = Merriweather({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-merriweather',
})

const notoSansUrdu = Noto_Sans_Arabic({
  weight: ['400', '700'],
  subsets: ['arabic'],
  variable: '--font-noto-sans-urdu',
  display: 'swap',
})

const notoNastaliq = localFont({
  src: '../public/fonts/NotoNastaliqUrdu-Regular.woff2',
  variable: '--font-noto-nastaliq',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'LocalLens - Pakistan ki khabar, aapki zaban mein',
  description: 'Hyperlocal Pakistani news aggregator in Urdu & English',
  openGraph: {
    title: 'LocalLens',
    description: 'Pakistan ki khabar, aapki zaban mein',
    url: 'https://locallens.pk',
    siteName: 'LocalLens',
    locale: 'en_PK',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${merriweather.variable} ${notoNastaliq.variable} ${notoSansUrdu.variable}`}>
      <body>
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  )
}