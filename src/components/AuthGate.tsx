import { useSession } from '../lib/useAuth'
import Login from '../pages/Login'
import { ReactNode } from 'react'

export default function AuthGate({ children }: { children: ReactNode }) {
  const { session, loading } = useSession()
  if (loading) return <main>Loading…</main>
  if (!session) return <Login />
  return <>{children}</>
}
