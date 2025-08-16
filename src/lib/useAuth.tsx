import { supabase } from './supabase'
import { useEffect, useState, createContext, useContext } from 'react'

export function useSession() {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<any>(null)
  
  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(r => {
      setSession(r.data.session)
      setLoading(false)
    })
    
    // Listen for auth changes
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      setLoading(false)
    })
    
    return () => sub.subscription.unsubscribe()
  }, [])
  
  return { session, loading }
}

export const AuthContext = createContext<{signOut: () => Promise<void>}>({ signOut: async () => {} })
export const useAuth = () => useContext(AuthContext)
