'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { OrderStatus } from '@/lib/types'
import { Loader2 } from 'lucide-react'

interface Props {
  orderId: string
  currentStatus: OrderStatus
}

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  paid: 'in_progress',
  in_progress: 'delivered',
}

const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  paid: 'Iniciar trabajo',
  in_progress: 'Marcar entregado',
}

export default function OrderStatusForm({ orderId, currentStatus }: Props) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const nextStatus = NEXT_STATUS[currentStatus]
  const nextLabel = NEXT_LABEL[currentStatus]

  if (!nextStatus) return null

  const handleUpdate = async () => {
    setLoading(true)
    await supabase
      .from('orders')
      .update({ status: nextStatus })
      .eq('id', orderId)
    setLoading(false)
    router.refresh()
  }

  return (
    <button
      onClick={handleUpdate}
      disabled={loading}
      className="flex items-center gap-1.5 text-xs bg-brand-600/10 border border-brand-500/30 text-brand-400 hover:bg-brand-600/20 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
    >
      {loading && <Loader2 className="w-3 h-3 animate-spin" />}
      {nextLabel}
    </button>
  )
}
