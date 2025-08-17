import './styles.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AuthGate from './components/AuthGate'
import NavBar from './components/NavBar'
import Items from './pages/Items'
import Movements from './pages/Movements'
import Dashboard from './pages/Dashboard'
import POS from './pages/POS'
import { supabase } from './lib/supabase'
import { AuthContext } from './lib/useAuth'
import { ThemeProvider } from './lib/useTheme'
import { useEffect, useState } from 'react'

const qc = new QueryClient()

function Router() {
  const [route, setRoute] = useState(location.hash || '#/')
  useEffect(() => {
    const onHash = () => setRoute(location.hash || '#/')
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])
  if (route.startsWith('#/movements')) return <Movements />
  if (route.startsWith('#/items')) return <Items />
  if (route.startsWith('#/pos')) return <POS />
  return <Dashboard />
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="inventauri-theme">
      <QueryClientProvider client={qc}>
        <AuthContext.Provider value={{ signOut: async () => { await supabase.auth.signOut() } }}>
          <AuthGate>
            <NavBar />
            <Router />
          </AuthGate>
        </AuthContext.Provider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
