import { Fraunces, Instrument_Sans, IBM_Plex_Mono } from 'next/font/google'
import './globals.css'

const display = Fraunces({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-display' })
const sans = Instrument_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-sans' })
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono' })

export const metadata = {
  title: 'Farhan Khan | AI Engineer',
  description: 'Computer Science & AI student at the University of Alberta and AI Engineer Intern at QuadReal. RAG applications, AI agents, and full-stack development.',
  keywords: 'Farhan Khan, AI Engineer, RAG, AI Agents, Full Stack Developer, React, .NET, Azure, AWS, University of Alberta',
  authors: [{ name: 'Farhan Khan' }],
  openGraph: {
    title: 'Farhan Khan | AI Engineer',
    description: 'I build AI systems people actually use.',
    type: 'website',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
