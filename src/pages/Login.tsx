import { supabase } from '../lib/supabase'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'login'|'signup'>('login')
  const [error, setError] = useState<string|undefined>()

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(undefined)
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) setError(error.message)
      } else {
        const { error } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            emailRedirectTo: window.location.origin
          }
        })
        if (error) {
          setError(error.message)
        } else {
          setError('Registrierung erfolgreich! Bitte überprüfen Sie Ihre E-Mails.')
        }
      }
    } catch (err) {
      console.error('Auth error:', err)
      setError('Ein unerwarteter Fehler ist aufgetreten.')
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">
            {mode === 'login' ? 'Anmelden' : 'Registrieren'}
          </CardTitle>
          <CardDescription className="text-center">
            {mode === 'login' ? 'Melden Sie sich in Ihrem Konto an' : 'Erstellen Sie ein neues Konto'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Input 
                type="email" 
                placeholder="E-Mail" 
                value={email} 
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Input 
                type="password" 
                placeholder="Passwort" 
                value={password} 
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            {error && (
              <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
                {error}
              </div>
            )}
            <Button type="submit" className="w-full">
              {mode === 'login' ? 'Anmelden' : 'Registrieren'}
            </Button>
          </form>
          <div className="mt-4 text-center">
            <Button 
              variant="ghost" 
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              className="text-sm"
            >
              {mode === 'login' ? 'Noch kein Konto? Registrieren' : 'Schon ein Konto? Anmelden'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
