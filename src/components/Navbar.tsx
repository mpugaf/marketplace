import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import NavbarMenu from './NavbarMenu'

export default async function Navbar() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let profile = null
  if (user) {
    const { data } = await supabase
      .from('profiles')
      .select('name, avatar_url, role')
      .eq('user_id', user.id)
      .single()
    profile = data
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-[#1e1e1e] bg-[#0f0f0f]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/" className="text-xl font-bold tracking-tight">
              Dev<span className="text-brand-500">Market</span>
            </Link>
            <div className="hidden md:flex items-center gap-6">
              <Link
                href="/services"
                className="text-gray-400 hover:text-white text-sm transition-colors"
              >
                Servicios
              </Link>
            </div>
          </div>
          <NavbarMenu profile={profile} isLoggedIn={!!user} />
        </div>
      </div>
    </nav>
  )
}
