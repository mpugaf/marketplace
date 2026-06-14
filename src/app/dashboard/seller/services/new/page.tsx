import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Category, Profile } from '@/lib/types'
import ServiceForm from '../../ServiceForm'

export default async function NewServicePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileRaw }, { data: categoriesRaw }] = await Promise.all([
    supabase.from('profiles').select('id, role').eq('user_id', user.id).single(),
    supabase.from('categories').select('*').order('label'),
  ])

  const profile = profileRaw as Pick<Profile, 'id' | 'role'> | null
  if (!profile || profile.role !== 'seller') redirect('/dashboard/buyer')

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Nuevo servicio</h1>
        <p className="text-gray-400 text-sm mt-1">Completa los detalles de tu servicio</p>
      </div>
      <ServiceForm sellerId={profile.id} categories={(categoriesRaw as Category[]) ?? []} />
    </div>
  )
}
