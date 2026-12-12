import Home from '@/components/Home'
import { published } from '@/lib/db'
export const dynamic = 'force-dynamic'
export default async function Page() {
  return <Home {...await published()} />
}
