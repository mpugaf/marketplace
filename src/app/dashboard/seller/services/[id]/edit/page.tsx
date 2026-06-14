import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import type { Category, Profile, Service } from '@/lib/types'
import ServiceForm from '../../../ServiceForm'

interface Props {
  params: Promise<{ id: string }>
}

export default async function EditServicePage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileRaw }, { data: serviceRaw }, { data: categoriesRaw }] = await Promise.all([
    supabase.from('profiles').select('id, role').eq('user_id', user.id).single(),
    supabase.from('services').select('*').eq('id', id).single(),
    supabase.from('categories').select('*').order('label'),
  ])

  const profile = profileRaw as Pick<Profile, 'id' | 'role'> | null
  const service = serviceRaw as Service | null

  if (!profile || profile.role !== 'seller') redirect('/dashboard/buyer')
  if (!service || service.seller_id !== profile.id) notFound()

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Editar servicio</h1>
        <p className="text-gray-400 text-sm mt-1">Actualiza los detalles de tu servicio</p>
      </div>
      <ServiceForm
        sellerId={profile.id}
        categories={(categoriesRaw as Category[]) ?? []}
        service={service}
      />
    </div>
  )
}
