import { createClient } from '@/lib/supabase/server'
import ServiceCard from '@/components/ServiceCard'
import type { Category, ServiceWithSeller } from '@/lib/types'
import Link from 'next/link'
import { Filter } from 'lucide-react'

export const revalidate = 30

interface SearchParams {
  category?: string
  min?: string
  max?: string
  sort?: string
}

interface Props {
  searchParams: Promise<SearchParams>
}

export default async function ServicesPage({ searchParams }: Props) {
  const { category, min, max, sort = 'newest' } = await searchParams
  const supabase = await createClient()

  const [{ data: categories }, { data: servicesRaw }] = await Promise.all([
    supabase.from('categories').select('*').order('label'),
    buildQuery(supabase, { category, min, max, sort }),
  ])

  const catMap: Record<string, Category> = {}
  for (const c of (categories as Category[] ?? [])) catMap[c.slug] = c

  const services: ServiceWithSeller[] = ((servicesRaw as ServiceWithSeller[]) ?? []).map(
    (s) => ({ ...s, category_info: s.category ? catMap[s.category] : null })
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Servicios digitales</h1>
        <p className="text-gray-400">
          {services.length} servicio{services.length !== 1 ? 's' : ''} disponible
          {services.length !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="lg:w-56 flex-shrink-0">
          <div className="bg-[#171717] border border-[#2a2a2a] rounded-xl p-4 sticky top-20">
            <div className="flex items-center gap-2 text-sm font-semibold mb-4">
              <Filter className="w-4 h-4 text-brand-500" />
              Filtros
            </div>

            <div className="mb-6">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Categoría</p>
              <div className="space-y-1">
                <FilterLink href="/services" active={!category} label="Todas" />
                {(categories as Category[] ?? []).map((cat) => (
                  <FilterLink
                    key={cat.slug}
                    href={`/services?category=${cat.slug}`}
                    active={category === cat.slug}
                    label={`${cat.icon} ${cat.label}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Ordenar por</p>
              <div className="space-y-1">
                {[
                  { value: 'newest', label: 'Más recientes' },
                  { value: 'price_asc', label: 'Precio: menor' },
                  { value: 'price_desc', label: 'Precio: mayor' },
                ].map(({ value, label }) => {
                  const params = new URLSearchParams()
                  if (category) params.set('category', category)
                  params.set('sort', value)
                  return (
                    <FilterLink
                      key={value}
                      href={`/services?${params.toString()}`}
                      active={sort === value}
                      label={label}
                    />
                  )
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Grid */}
        <div className="flex-1">
          {services.length === 0 ? (
            <div className="text-center py-24 text-gray-500">
              <p className="text-4xl mb-4">🔍</p>
              <p className="text-lg">No hay servicios con esos filtros</p>
              <Link href="/services" className="mt-3 inline-block text-brand-400 text-sm">
                Ver todos los servicios
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {services.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function FilterLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={`block text-sm px-3 py-1.5 rounded-lg transition-colors truncate ${
        active
          ? 'bg-brand-600/20 text-brand-400 font-medium'
          : 'text-gray-400 hover:text-white hover:bg-[#252525]'
      }`}
    >
      {label}
    </Link>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildQuery(supabase: any, { category, min, max, sort }: SearchParams) {
  let q = supabase
    .from('services')
    .select('*, seller:profiles!seller_id(*)')
    .eq('is_active', true)

  if (category) q = q.eq('category', category)
  if (min) q = q.gte('price_usd', Number(min))
  if (max) q = q.lte('price_usd', Number(max))

  switch (sort) {
    case 'price_asc':
      q = q.order('price_usd', { ascending: true })
      break
    case 'price_desc':
      q = q.order('price_usd', { ascending: false })
      break
    default:
      q = q.order('created_at', { ascending: false })
  }

  return q
}
