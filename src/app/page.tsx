import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import ServiceCard from '@/components/ServiceCard'
import type { Category, ServiceWithSeller } from '@/lib/types'
import { ArrowRight, Zap, Shield, Star } from 'lucide-react'

export const revalidate = 60

export default async function HomePage() {
  const supabase = await createClient()

  const [{ data: categories }, { data: featuredRaw }] = await Promise.all([
    supabase.from('categories').select('*').order('label'),
    supabase
      .from('services')
      .select('*, seller:profiles!seller_id(*)')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(8),
  ])

  const catMap: Record<string, Category> = {}
  for (const c of categories ?? []) catMap[c.slug] = c

  const featured: ServiceWithSeller[] = (featuredRaw ?? []).map((s) => ({
    ...s,
    category_info: s.category ? catMap[s.category] : null,
  })) as ServiceWithSeller[]

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-brand-500/10 border border-brand-500/20 rounded-full px-4 py-1.5 text-sm text-brand-400 mb-6">
              <Zap className="w-3.5 h-3.5" />
              La plataforma para devs profesionales
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Tu proyecto digital,{' '}
              <span className="text-brand-500">en manos expertas</span>
            </h1>
            <p className="text-gray-400 text-lg mb-8 leading-relaxed">
              Conecta con desarrolladores verificados para construir sitios, apps, dashboards,
              marketplaces y más. Calidad profesional, entrega garantizada.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white px-6 py-3 rounded-xl font-semibold transition-colors"
              >
                Explorar servicios
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/auth/register?role=seller"
                className="inline-flex items-center gap-2 border border-[#2a2a2a] hover:border-brand-500/50 text-gray-300 hover:text-white px-6 py-3 rounded-xl font-semibold transition-colors"
              >
                Ser seller
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 mt-12">
            {[
              { icon: Shield, label: 'Pago seguro con Stripe' },
              { icon: Star, label: 'Sellers verificados con rating' },
              { icon: Zap, label: 'Entrega en tiempo garantizado' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-gray-400 text-sm">
                <Icon className="w-4 h-4 text-brand-500" />
                {label}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Categories ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-2xl font-bold mb-2">¿Qué necesitas construir?</h2>
        <p className="text-gray-400 mb-8">Elige una categoría para filtrar los servicios</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(categories ?? []).map((cat: Category) => (
            <Link
              key={cat.slug}
              href={`/services?category=${cat.slug}`}
              className="group bg-[#171717] border border-[#2a2a2a] rounded-xl p-4 hover:border-brand-500/40 hover:bg-[#1a1a1a] transition-all"
            >
              <div className="text-2xl mb-2">{cat.icon}</div>
              <p className="text-sm text-gray-300 group-hover:text-white transition-colors font-medium leading-snug">
                {cat.label}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Featured services ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold mb-1">Servicios destacados</h2>
            <p className="text-gray-400 text-sm">Los más recientes de nuestra comunidad</p>
          </div>
          <Link
            href="/services"
            className="flex items-center gap-1 text-brand-400 hover:text-brand-300 text-sm transition-colors"
          >
            Ver todos <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <p className="text-4xl mb-4">🚀</p>
            <p>Aún no hay servicios publicados. ¡Sé el primero!</p>
            <Link
              href="/auth/register?role=seller"
              className="mt-4 inline-block text-brand-400 hover:text-brand-300 text-sm"
            >
              Registrarse como seller →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
