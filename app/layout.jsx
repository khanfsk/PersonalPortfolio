import { display, sans, mono } from './fontfaces'
import './globals.css'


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
