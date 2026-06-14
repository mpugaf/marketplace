'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getInitials } from '@/lib/utils'
import type { Profile } from '@/lib/types'
import Image from 'next/image'
import { ChevronDown, LayoutDashboard, LogOut } from 'lucide-react'

interface Props {
  profile: Pick<Profile, 'name' | 'avatar_url' | 'role'> | null
  isLoggedIn: boolean
}

export default function NavbarMenu({ profile, isLoggedIn }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const dashboardPath =
    profile?.role === 'seller'
      ? '/dashboard/seller'
      : profile?.role === 'admin'
        ? '/dashboard/admin'
        : '/dashboard/buyer'

  if (!isLoggedIn) {
    return (
      <div className="flex items-center gap-3">
        <Link
          href="/auth/login"
          className="text-gray-300 hover:text-white text-sm transition-colors"
        >
          Iniciar sesión
        </Link>
        <Link
          href="/auth/register"
          className="bg-brand-600 hover:bg-brand-500 text-white text-sm px-4 py-2 rounded-lg transition-colors font-medium"
        >
          Registrarse
        </Link>
      </div>
    )
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 hover:bg-[#1e1e1e] rounded-lg px-2 py-1.5 transition-colors"
      >
        <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center text-xs font-bold overflow-hidden flex-shrink-0">
          {profile?.avatar_url ? (
            <Image
              src={profile.avatar_url}
              alt={profile.name}
              width={28}
              height={28}
              className="object-cover"
            />
          ) : (
            getInitials(profile?.name ?? '?')
          )}
        </div>
        <span className="text-sm text-gray-300 hidden sm:block max-w-[120px] truncate">
          {profile?.name}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl shadow-xl overflow-hidden z-50">
          <Link
            href={dashboardPath}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-4 py-3 text-sm text-gray-300 hover:bg-[#252525] hover:text-white transition-colors"
          >
            <LayoutDashboard className="w-4 h-4 text-gray-500" />
            Mi Dashboard
          </Link>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-4 py-3 text-sm text-gray-300 hover:bg-[#252525] hover:text-white transition-colors border-t border-[#2a2a2a]"
          >
            <LogOut className="w-4 h-4 text-gray-500" />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  )
}
