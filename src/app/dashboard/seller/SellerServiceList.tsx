'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Service } from '@/lib/types'
import { formatUSD, formatDate } from '@/lib/utils'
import { Edit2, Trash2, Eye, EyeOff, Package } from 'lucide-react'

interface Props {
  services: Service[]
}

export default function SellerServiceList({ services: initial }: Props) {
  const [services, setServices] = useState(initial)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [toggling, setToggling] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este servicio? Esta acción no se puede deshacer.')) return
    setDeleting(id)
    const { error } = await supabase.from('services').delete().eq('id', id)
    if (!error) {
      setServices((prev) => prev.filter((s) => s.id !== id))
    }
    setDeleting(null)
  }

  const handleToggle = async (service: Service) => {
    setToggling(service.id)
    const { error } = await supabase
      .from('services')
      .update({ is_active: !service.is_active })
      .eq('id', service.id)
    if (!error) {
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, is_active: !s.is_active } : s))
      )
    }
    setToggling(null)
    router.refresh()
  }

  if (services.length === 0) {
    return (
      <div className="text-center py-16 text-gray-500">
        <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p>No tienes servicios aún.</p>
        <Link
          href="/dashboard/seller/services/new"
          className="mt-3 inline-block text-brand-400 hover:text-brand-300 text-sm"
        >
          Crea tu primer servicio →
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {services.map((service) => (
        <div
          key={service.id}
          className={`bg-[#171717] border rounded-xl p-4 transition-opacity ${
            service.is_active ? 'border-[#2a2a2a]' : 'border-[#2a2a2a] opacity-60'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-sm truncate">{service.title}</p>
                {!service.is_active && (
                  <span className="text-[10px] bg-[#252525] text-gray-500 px-1.5 py-0.5 rounded">
                    Oculto
                  </span>
                )}
              </div>
              <p className="text-gray-500 text-xs mt-0.5">
                {formatUSD(service.price_usd)} · {service.delivery_days} días ·{' '}
                {formatDate(service.created_at)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleToggle(service)}
                disabled={toggling === service.id}
                title={service.is_active ? 'Ocultar' : 'Mostrar'}
                className="p-2 text-gray-400 hover:text-white hover:bg-[#252525] rounded-lg transition-colors disabled:opacity-40"
              >
                {service.is_active ? (
                  <Eye className="w-4 h-4" />
                ) : (
                  <EyeOff className="w-4 h-4" />
                )}
              </button>

              <Link
                href={`/dashboard/seller/services/${service.id}/edit`}
                className="p-2 text-gray-400 hover:text-white hover:bg-[#252525] rounded-lg transition-colors"
                title="Editar"
              >
                <Edit2 className="w-4 h-4" />
              </Link>

              <button
                onClick={() => handleDelete(service.id)}
                disabled={deleting === service.id}
                title="Eliminar"
                className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-40"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <Link
                href={`/services/${service.id}`}
                target="_blank"
                className="text-xs text-brand-400 hover:text-brand-300 px-3 py-1.5 border border-brand-500/30 rounded-lg transition-colors"
              >
                Ver
              </Link>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
