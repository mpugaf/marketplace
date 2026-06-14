import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import type { Category, Profile, ReviewWithBuyer, ServiceWithSeller } from '@/lib/types'
import { formatDate, getInitials } from '@/lib/utils'
import StarRating from '@/components/StarRating'
import ServiceCard from '@/components/ServiceCard'
import { ExternalLink, Calendar } from 'lucide-react'

export const revalidate = 60

interface Props {
  params: Promise<{ id: string }>
}

export default async function SellerProfilePage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: sellerRaw } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .eq('role', 'seller')
    .single()

  if (!sellerRaw) notFound()
  const seller = sellerRaw as Profile

  const [{ data: servicesRaw }, { data: reviewsRaw }, { data: categoriesRaw }] =
    await Promise.all([
      supabase
        .from('services')
        .select('*, seller:profiles!seller_id(*)')
        .eq('seller_id', id)
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabase
        .from('reviews')
        .select('*, buyer:profiles!buyer_id(id, name, avatar_url)')
        .eq('seller_id', id)
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('*'),
    ])

  const catMap: Record<string, Category> = {}
  for (const c of (categoriesRaw as Category[]) ?? []) catMap[c.slug] = c

  const services: ServiceWithSeller[] = ((servicesRaw as ServiceWithSeller[]) ?? []).map((s) => ({
    ...s,
    category_info: s.category ? catMap[s.category] : null,
  }))

  const reviews = (reviewsRaw as ReviewWithBuyer[]) ?? []

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-1">
          <div className="bg-[#171717] border border-[#2a2a2a] rounded-2xl p-6 sticky top-20">
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-full bg-brand-600 flex items-center justify-center text-2xl font-bold mb-4 overflow-hidden">
                {seller.avatar_url ? (
                  <Image
                    src={seller.avatar_url}
                    alt={seller.name}
                    width={80}
                    height={80}
                    className="object-cover"
                  />
                ) : (
                  getInitials(seller.name || '?')
                )}
              </div>
              <h1 className="text-xl font-bold">{seller.name}</h1>
              {Number(seller.rating_avg) > 0 && (
                <div className="flex items-center gap-1.5 mt-2">
                  <StarRating rating={seller.rating_avg} />
                  <span className="text-sm text-gray-400">
                    {Number(seller.rating_avg).toFixed(1)}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-1 text-gray-500 text-xs mt-2">
                <Calendar className="w-3 h-3" />
                Miembro desde {formatDate(seller.created_at)}
              </div>
            </div>

            {seller.bio && (
              <p className="text-gray-400 text-sm mt-5 leading-relaxed">{seller.bio}</p>
            )}

            {seller.stack?.length > 0 && (
              <div className="mt-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Stack</p>
                <div className="flex flex-wrap gap-1.5">
                  {seller.stack.map((tech: string) => (
                    <span
                      key={tech}
                      className="bg-[#252525] text-gray-400 text-[11px] px-2 py-0.5 rounded-md"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {seller.portfolio_url && (
              <a
                href={seller.portfolio_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex items-center gap-1.5 text-brand-400 hover:text-brand-300 text-sm transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Portafolio externo
              </a>
            )}
          </div>
        </aside>

        {/* Main */}
        <main className="lg:col-span-3 space-y-10">
          <section>
            <h2 className="text-xl font-bold mb-4">Servicios activos ({services.length})</h2>
            {services.length === 0 ? (
              <p className="text-gray-500">Este seller no tiene servicios activos aún.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {services.map((s) => (
                  <ServiceCard key={s.id} service={s} />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-xl font-bold mb-4">Reseñas ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <p className="text-gray-500">Aún no hay reseñas para este seller.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div key={review.id} className="bg-[#171717] border border-[#2a2a2a] rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-brand-600 flex items-center justify-center text-xs font-bold overflow-hidden flex-shrink-0">
                        {getInitials(review.buyer?.name ?? '?')}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{review.buyer?.name}</span>
                          <StarRating rating={review.rating} size="sm" />
                          <span className="text-gray-500 text-xs ml-auto">
                            {formatDate(review.created_at)}
                          </span>
                        </div>
                        {review.comment && (
                          <p className="text-gray-400 text-sm">{review.comment}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}
