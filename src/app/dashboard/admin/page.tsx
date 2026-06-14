import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Profile, Service, Order, OrderStatus } from '@/lib/types'
import { formatUSD, formatDate, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/lib/utils'
import Link from 'next/link'
import { Users, Package, ClipboardList } from 'lucide-react'

interface Props {
  searchParams: Promise<{ tab?: string }>
}

export default async function AdminDashboard({ searchParams }: Props) {
  const { tab = 'users' } = await searchParams
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('user_id', user.id)
    .single()

  if (!profile || (profile as Profile).role !== 'admin') redirect('/')

  const [{ data: users }, { data: services }, { data: orders }] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase
      .from('services')
      .select('*, seller:profiles!seller_id(name)')
      .order('created_at', { ascending: false }),
    supabase
      .from('orders')
      .select(
        '*, service:services(title), buyer:profiles!buyer_id(name), seller:profiles!seller_id(name)'
      )
      .order('created_at', { ascending: false }),
  ])

  const userList = (users as Profile[]) ?? []
  const serviceList = (services as (Service & { seller: { name: string } | null })[]) ?? []
  const orderList =
    (orders as (Order & {
      service: { title: string } | null
      buyer: { name: string } | null
      seller: { name: string } | null
    })[]) ?? []

  const tabs = [
    { key: 'users', label: 'Usuarios', icon: Users, count: userList.length },
    { key: 'services', label: 'Servicios', icon: Package, count: serviceList.length },
    { key: 'orders', label: 'Órdenes', icon: ClipboardList, count: orderList.length },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Panel de Administración</h1>
        <p className="text-gray-400 text-sm mt-1">Vista completa del marketplace</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {tabs.map(({ key, label, icon: Icon, count }) => (
          <div key={key} className="bg-[#171717] border border-[#2a2a2a] rounded-xl p-4">
            <Icon className="w-5 h-5 text-brand-500 mb-2" />
            <p className="text-2xl font-bold">{count}</p>
            <p className="text-gray-500 text-xs mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#2a2a2a] mb-8">
        {tabs.map(({ key, label, icon: Icon }) => (
          <Link
            key={key}
            href={`/dashboard/admin?tab=${key}`}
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

      {tab === 'users' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-[#2a2a2a]">
                <th className="pb-3 pr-4">Nombre</th>
                <th className="pb-3 pr-4">Rol</th>
                <th className="pb-3 pr-4">Rating</th>
                <th className="pb-3">Registrado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e1e1e]">
              {userList.map((u) => (
                <tr key={u.id} className="hover:bg-[#171717] transition-colors">
                  <td className="py-3 pr-4">
                    <p className="font-medium text-white">{u.name || '(sin nombre)'}</p>
                    <p className="text-gray-500 text-xs">{u.id.slice(0, 8)}…</p>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full border ${
                        u.role === 'seller'
                          ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                          : u.role === 'admin'
                            ? 'bg-red-500/10 text-red-400 border-red-500/20'
                            : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-gray-400">
                    {u.role === 'seller' && Number(u.rating_avg) > 0
                      ? `⭐ ${Number(u.rating_avg).toFixed(1)}`
                      : '—'}
                  </td>
                  <td className="py-3 text-gray-400">{formatDate(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'services' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-[#2a2a2a]">
                <th className="pb-3 pr-4">Título</th>
                <th className="pb-3 pr-4">Seller</th>
                <th className="pb-3 pr-4">Precio</th>
                <th className="pb-3 pr-4">Estado</th>
                <th className="pb-3">Creado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e1e1e]">
              {serviceList.map((s) => (
                <tr key={s.id} className="hover:bg-[#171717] transition-colors">
                  <td className="py-3 pr-4">
                    <Link
                      href={`/services/${s.id}`}
                      className="font-medium text-white hover:text-brand-400 transition-colors"
                    >
                      {s.title}
                    </Link>
                  </td>
                  <td className="py-3 pr-4 text-gray-400">{s.seller?.name ?? '—'}</td>
                  <td className="py-3 pr-4 text-gray-400">{formatUSD(s.price_usd)}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full border ${
                        s.is_active
                          ? 'bg-green-500/10 text-green-400 border-green-500/20'
                          : 'bg-gray-500/10 text-gray-400 border-gray-500/20'
                      }`}
                    >
                      {s.is_active ? 'Activo' : 'Oculto'}
                    </span>
                  </td>
                  <td className="py-3 text-gray-400">{formatDate(s.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orders' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-[#2a2a2a]">
                <th className="pb-3 pr-4">Servicio</th>
                <th className="pb-3 pr-4">Comprador</th>
                <th className="pb-3 pr-4">Seller</th>
                <th className="pb-3 pr-4">Precio</th>
                <th className="pb-3 pr-4">Estado</th>
                <th className="pb-3">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e1e1e]">
              {orderList.map((o) => (
                <tr key={o.id} className="hover:bg-[#171717] transition-colors">
                  <td className="py-3 pr-4 text-white">{o.service?.title ?? 'Eliminado'}</td>
                  <td className="py-3 pr-4 text-gray-400">{o.buyer?.name ?? '—'}</td>
                  <td className="py-3 pr-4 text-gray-400">{o.seller?.name ?? '—'}</td>
                  <td className="py-3 pr-4 text-gray-400">{formatUSD(o.price_usd)}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full border ${ORDER_STATUS_COLORS[o.status as OrderStatus]}`}
                    >
                      {ORDER_STATUS_LABELS[o.status]}
                    </span>
                  </td>
                  <td className="py-3 text-gray-400">{formatDate(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
