import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Order, OrderWithDetails, Profile, Service } from '@/lib/types'
import { formatUSD, formatDate, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/lib/utils'
import Link from 'next/link'
import ReviewForm from './ReviewForm'
import { ShoppingBag, ExternalLink } from 'lucide-react'

export default async function BuyerDashboard() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profileRaw } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  const profile = profileRaw as Profile | null
  if (!profile) redirect('/auth/login')
  if (profile.role === 'seller') redirect('/dashboard/seller')
  if (profile.role === 'admin') redirect('/dashboard/admin')

  const { data: ordersRaw } = await supabase
    .from('orders')
    .select('*, service:services(*), seller:profiles!seller_id(*), review:reviews(*)')
    .eq('buyer_id', profile.id)
    .order('created_at', { ascending: false })

  const orders = (
    ordersRaw as (Order & {
      service: Service | null
      seller: Profile | null
      review: { id: string } | null
    })[]
  ) ?? []

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Mis órdenes</h1>
        <p className="text-gray-400 text-sm mt-1">Hola, {profile.name}</p>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-24 text-gray-500">
          <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-lg mb-2">Aún no has contratado ningún servicio</p>
          <Link href="/services" className="text-brand-400 hover:text-brand-300 text-sm">
            Explorar servicios →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-[#171717] border border-[#2a2a2a] rounded-xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <p className="font-semibold">{order.service?.title ?? 'Servicio eliminado'}</p>
                      <p className="text-gray-500 text-sm mt-0.5">
                        Seller:{' '}
                        <Link
                          href={`/sellers/${order.seller_id}`}
                          className="text-gray-400 hover:text-white transition-colors"
                        >
                          {order.seller?.name}
                        </Link>{' '}
                        · {formatDate(order.created_at)}
                      </p>
                    </div>
                    {order.service && (
                      <Link
                        href={`/services/${order.service.id}`}
                        target="_blank"
                        className="text-gray-500 hover:text-white transition-colors"
                        title="Ver servicio"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="font-bold">{formatUSD(order.price_usd)}</span>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full border ${ORDER_STATUS_COLORS[order.status]}`}
                  >
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>
              </div>

              {['delivered', 'completed'].includes(order.status) && !order.review && (
                <div className="mt-4 pt-4 border-t border-[#2a2a2a]">
                  <p className="text-sm text-gray-400 mb-3">
                    ¿Cómo fue tu experiencia? Deja una reseña al seller.
                  </p>
                  <ReviewForm
                    orderId={order.id}
                    buyerId={profile.id}
                    sellerId={order.seller_id}
                  />
                </div>
              )}

              {order.review && (
                <div className="mt-4 pt-4 border-t border-[#2a2a2a]">
                  <p className="text-xs text-green-400">✓ Ya dejaste una reseña para esta orden</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
