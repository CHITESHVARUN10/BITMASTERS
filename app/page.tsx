import Home from '@/components/Home'
import { published, withDatabase } from '@/lib/db'
import { findTheme, presets } from '@/lib/themes'
export const dynamic = 'force-dynamic'
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string | string[]; accent?: string }>
}) {
  const [data, query] = await Promise.all([withDatabase(published), searchParams])
  const preview = findTheme(query.theme)
  if (preview) {
    const accent =
      typeof query.accent === 'string' && /^[a-f0-9]{6}$/i.test(query.accent)
        ? '#' + query.accent
        : presets[preview].accent
    data.site = { ...data.site, theme: preview, accent }
  }
  return <Home {...data} preview={!!preview} />
}
