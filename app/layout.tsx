import type { Metadata, Viewport } from 'next'
import { Fraunces, Inter, Lilita_One } from 'next/font/google'
import './globals.css'
import './station.css'
import MagicLayer from '@/components/MagicLayer'
const sign=Lilita_One({weight:'400',subsets:['latin'],variable:'--sign',display:'swap'})


const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  axes: ['SOFT', 'WONK'],
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'KinderQuill | Imagination Station',
  description:
    'Make a painted picture book for your little one in minutes. Describe an idea, we paint every page.',
  icons: {
    icon: '/favicon.svg',
  },
}

export const viewport: Viewport = {
  themeColor: '#0b2031',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${sign.variable} ${fraunces.variable} ${inter.variable}`}>
      <body>
        {children}
        <MagicLayer/>
      </body>
    </html>
  )
}
