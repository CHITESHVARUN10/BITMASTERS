import Workspace from '@/components/Workspace'
export const metadata = { title: 'Client portal / BitMasters', robots: { index: false } }
export default function Portal() {
  return <Workspace admin={false} />
}
