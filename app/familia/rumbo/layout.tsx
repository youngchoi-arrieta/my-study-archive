import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = { title: 'Rumbo', robots: { index: false, follow: false } }
export const viewport: Viewport = { themeColor: '#030712' }

export default function RumboLayout({ children }: { children: React.ReactNode }) {
  return children
}
