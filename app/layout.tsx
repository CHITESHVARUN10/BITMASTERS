import '@fontsource-variable/inter-tight/index.css'
import '@fontsource-variable/manrope/index.css'
import './globals.css'
import '@fontsource-variable/space-grotesk'
import '@fontsource/barlow-condensed/latin-800.css'
import './themes.css'
import '@fontsource-variable/outfit'
import './editions.css'
export const metadata = {
  title: 'BitMasters — Independent software studio',
  description: 'Three engineers in India building websites, mobile apps and custom software.',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
