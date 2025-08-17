import { useAuth } from '../lib/useAuth'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from './ThemeToggle'

export default function NavBar() {
  const { signOut } = useAuth()
  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <div className="mr-4 hidden md:flex">
          <a href="#/" className="mr-6 flex items-center space-x-2">
            <span className="hidden font-bold sm:inline-block">
              Inventauri
            </span>
          </a>
          <nav className="flex items-center space-x-6 text-sm font-medium">
            <a href="#/" className="transition-colors hover:text-foreground/80">
              Dashboard
            </a>
            <a href="#/items" className="transition-colors hover:text-foreground/80">
              Artikel
            </a>
            <a href="#/movements" className="transition-colors hover:text-foreground/80">
              Bewegungen
            </a>
            <a href="#/pos" className="transition-colors hover:text-foreground/80">
              POS
            </a>
          </nav>
        </div>
        <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
          <ThemeToggle />
          <Button variant="ghost" onClick={() => signOut()}>
            Abmelden
          </Button>
        </div>
      </div>
    </header>
  )
}
