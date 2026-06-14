import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { OrderWithDetails, Profile, Service } from '@/lib/types'
import { formatUSD, formatDate, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/lib/utils'
import Link from 'next/link'
import SellerServiceList from './SellerServiceList'
import SellerProfileForm from './SellerProfileForm'
import OrderStatusForm from './OrderStatusForm'
import { Plus, Package, ClipboardList, User, Star, DollarSign } from 'lucide-react'

interface Props {
  searchParams: Promise<{ tab?: string }>
}

export default async function SellerDashboard({ searchParams }: Props) {
  const { tab = 'services' } = await searchParams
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
  if (!profile || profile.role !== 'seller') redirect('/dashboard/buyer')

  const [{ data: servicesRaw }, { data: ordersRaw }] = await Promise.all([
    supabase
      .from('services')
      .select('*')
      .eq('seller_id', profile.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('orders')
      .select('*, service:services(*), buyer:profiles!buyer_id(*)')
      .eq('seller_id', profile.id)
      .order('created_at', { ascending: false }),
  ])

  const services = (servicesRaw as Service[]) ?? []
  const orders = (ordersRaw as OrderWithDetails[]) ?? []

  const totalEarnings = orders
    .filter((o) => ['paid', 'in_progress', 'delivered', 'completed'].includes(o.status))
    .reduce((acc, o) => acc + Number(o.price_usd), 0)

  const tabs = [
    { key: 'services', label: 'Servicios', icon: Package },
    { key: 'orders', label: 'Órdenes', icon: ClipboardList },
    { key: 'profile', label: 'Perfil', icon: User },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Dashboard Seller</h1>
        <p className="text-gray-400 text-sm mt-1">Hola, {profile.name}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Servicios', value: services.length, icon: Package, color: 'text-blue-400' },
          { label: 'Órdenes', value: orders.length, icon: ClipboardList, color: 'text-purple-400' },
          {
            label: 'Rating',
            value: profile.rating_avg > 0 ? Number(profile.rating_avg).toFixed(1) : '—',
            icon: Star,
            color: 'text-yellow-400',
          },
          { label: 'Ganancias', value: formatUSD(totalEarnings), icon: DollarSign, color: 'text-green-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-[#171717] border border-[#2a2a2a] rounded-xl p-4">
            <Icon className={`w-5 h-5 ${color} mb-2`} />
            <p className="text-xl font-bold">{value}</p>
            <p className="text-gray-500 text-xs mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#2a2a2a] mb-8">
        {tabs.map(({ key, label, icon: Icon }) => (
          <Link
            key={key}
            href={`/dashboard/seller?tab=${key}`}
            className={`flex items-center gap-2 px-4 py-3 text-sm border-b-2 transition-colors -mb-px ${
              tab === key
                ? 'border-brand-500 text-white font-medium'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Link>
        ))}
      </div>

      {tab === 'services' && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold">Mis servicios</h2>
            <Link
              href="/dashboard/seller/services/new"
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white text-sm px-4 py-2 rounded-lg transition-colors font-medium"
            >
              <Plus className="w-4 h-4" />
              Nuevo servicio
            </Link>
          </div>
          <SellerServiceList services={services} />
        </div>
      )}

      {tab === 'orders' && (
        <div>
          <h2 className="text-lg font-semibold mb-6">Órdenes recibidas</h2>
          {orders.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>Aún no tienes órdenes. ¡Publica un servicio!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div key={order.id} className="bg-[#171717] border border-[#2a2a2a] rounded-xl p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex-1">
                      <p className="font-medium text-sm">
                        {(order.service as Service | null)?.title ?? 'Servicio eliminado'}
                      </p>
                      <p className="text-gray-500 text-xs mt-0.5">
                        Comprador: {(order.buyer as Profile | null)?.name} · {formatDate(order.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-sm">{formatUSD(order.price_usd)}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full border ${ORDER_STATUS_COLORS[order.status]}`}
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                      <OrderStatusForm orderId={order.id} currentStatus={order.status} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <div>
          <h2 className="text-lg font-semibold mb-6">Mi perfil público</h2>
          <SellerProfileForm profile={profile} />
        </div>
      )}
    </div>
  )
}
