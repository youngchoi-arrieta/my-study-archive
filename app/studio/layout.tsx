import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: '셀프온보딩 스튜디오',
  manifest: '/studio.webmanifest',
  appleWebApp: { capable: true, title: '스튜디오', statusBarStyle: 'black-translucent' },
}

export const viewport: Viewport = { themeColor: '#030712' }

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children
}
