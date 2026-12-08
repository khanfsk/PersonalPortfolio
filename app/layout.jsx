import { display, sans, mono } from './fontfaces'
import './globals.css'


export const metadata = {
  metadataBase: new URL('https://farhandoes.dev'),
  title: 'Farhan Khan | AI Engineer',
  description: 'Computer Science & AI student at the University of Alberta and AI Engineer Intern at QuadReal. RAG applications, AI agents, and full-stack development.',
  keywords: 'Farhan Khan, AI Engineer, RAG, AI Agents, Full Stack Developer, React, .NET, Azure, AWS, University of Alberta',
  authors: [{ name: 'Farhan Khan' }],
  openGraph: {
    title: 'Farhan Khan | AI Engineer',
    description: 'I build AI systems people actually use. Also: a 3D Saudi drift game in my Prado.',
    type: 'website',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'A white Land Cruiser Prado drifting on a desert lot' }],
  },
  twitter: { card: 'summary_large_image' },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
