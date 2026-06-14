import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import type { Profile, ReviewWithBuyer, Service } from '@/lib/types'
import { formatUSD, formatDate, getInitials } from '@/lib/utils'
import StarRating from '@/components/StarRating'
import CheckoutButton from './CheckoutButton'
import { Clock, CheckCircle2, ExternalLink, User } from 'lucide-react'

export const revalidate = 60

interface Props {
  params: Promise<{ id: string }>
}

export default async function ServiceDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: serviceRaw } = await supabase
    .from('services')
    .select('*, seller:profiles!seller_id(*), category_data:categories!category(*)')
    .eq('id', id)
    .eq('is_active', true)
    .single()

  if (!serviceRaw) notFound()

  const service = serviceRaw as Service & {
    seller: Profile
    category_data: { slug: string; label: string; icon: string } | null
  }

  const { data: reviewsRaw } = await supabase
    .from('reviews')
    .select('*, buyer:profiles!buyer_id(id, name, avatar_url)')
    .eq('seller_id', service.seller_id)
    .order('created_at', { ascending: false })
    .limit(10)

  const reviews = (reviewsRaw as ReviewWithBuyer[]) ?? []
  const seller = service.seller
  const catInfo = service.category_data

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ── Main content ── */}
        <div className="lg:col-span-2 space-y-8">
          {service.thumbnail_url && (
            <div className="aspect-video relative rounded-2xl overflow-hidden bg-[#171717]">
              <Image
                src={service.thumbnail_url}
                alt={service.title}
                fill
                className="object-cover"
                priority
              />
            </div>
          )}

          <div>
            {catInfo && (
              <div className="inline-flex items-center gap-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs px-3 py-1 rounded-full mb-3">
                {catInfo.icon} {catInfo.label}
              </div>
            )}
            <h1 className="text-2xl sm:text-3xl font-bold mb-3">{service.title}</h1>
            <div className="flex items-center gap-4 text-sm text-gray-400">
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {service.delivery_days} días de entrega
              </span>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold mb-3">Descripción</h2>
            <p className="text-gray-400 leading-relaxed whitespace-pre-wrap">
              {service.description}
            </p>
          </div>

          {service.features.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-3">¿Qué incluye?</h2>
              <ul className="space-y-2">
                {service.features.map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-gray-300">
                    <CheckCircle2 className="w-4 h-4 text-brand-500 mt-0.5 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {service.demo_url && (
            <div>
              <h2 className="text-lg font-semibold mb-3">Demo</h2>
              <a
                href={service.demo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-brand-400 hover:text-brand-300 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Ver demo en vivo
              </a>
            </div>
          )}

          {reviews.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Reseñas del seller ({reviews.length})</h2>
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div key={review.id} className="bg-[#171717] border border-[#2a2a2a] rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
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
            </div>
          )}
        </div>

        {/* ── Sidebar ── */}
        <div className="space-y-4">
          <div className="bg-[#171717] border border-[#2a2a2a] rounded-2xl p-5 sticky top-20">
            <div className="mb-4">
              <p className="text-gray-400 text-sm">Precio</p>
              <p className="text-3xl font-bold">{formatUSD(service.price_usd)}</p>
              <p className="text-gray-500 text-sm mt-1">
                Entrega en {service.delivery_days} día{service.delivery_days !== 1 ? 's' : ''}
              </p>
            </div>
            <CheckoutButton serviceId={service.id} />
            {service.demo_url && (
              <a
                href={service.demo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full mt-3 flex items-center justify-center gap-2 border border-[#2a2a2a] hover:border-brand-500/40 text-gray-400 hover:text-white text-sm py-2.5 rounded-xl transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Ver demo
              </a>
            )}
          </div>

          <div className="bg-[#171717] border border-[#2a2a2a] rounded-2xl p-5">
            <Link href={`/sellers/${seller.id}`} className="flex items-center gap-3 mb-4 group">
              <div className="w-12 h-12 rounded-full bg-brand-600 flex items-center justify-center font-bold text-lg overflow-hidden flex-shrink-0">
                {seller.avatar_url ? (
                  <Image
                    src={seller.avatar_url}
                    alt={seller.name}
                    width={48}
                    height={48}
                    className="object-cover"
                  />
                ) : (
                  getInitials(seller.name || '?')
                )}
              </div>
              <div>
                <p className="font-semibold group-hover:text-brand-400 transition-colors">
                  {seller.name}
                </p>
                <p className="text-xs text-gray-500">Seller verificado</p>
              </div>
            </Link>

            {Number(seller.rating_avg) > 0 && (
              <div className="flex items-center gap-2 mb-3">
                <StarRating rating={seller.rating_avg} />
                <span className="text-sm text-gray-400">
                  {Number(seller.rating_avg).toFixed(1)}
                </span>
              </div>
            )}

            {seller.bio && (
              <p className="text-gray-400 text-sm line-clamp-3 mb-3">{seller.bio}</p>
            )}

            {seller.stack?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {seller.stack.map((tech: string) => (
                  <span key={tech} className="bg-[#252525] text-gray-400 text-[11px] px-2 py-0.5 rounded-md">
                    {tech}
                  </span>
                ))}
              </div>
            )}

            {seller.portfolio_url && (
              <a
                href={seller.portfolio_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-brand-400 hover:text-brand-300 text-sm transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Ver portafolio
              </a>
            )}

            <Link
              href={`/sellers/${seller.id}`}
              className="mt-3 flex items-center gap-1.5 text-gray-400 hover:text-white text-sm transition-colors"
            >
              <User className="w-3.5 h-3.5" />
              Ver perfil completo
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
