'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Star, Loader2 } from 'lucide-react'

interface Props {
  orderId: string
  buyerId: string
  sellerId: string
}

export default function ReviewForm({ orderId, buyerId, sellerId }: Props) {
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (rating === 0) {
      setError('Selecciona una puntuación')
      return
    }
    setLoading(true)
    setError('')

    const { error: err } = await supabase.from('reviews').insert({
      order_id: orderId,
      buyer_id: buyerId,
      seller_id: sellerId,
      rating,
      comment,
    })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    router.refresh()
  }

  const display = hovered || rating

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Star selector */}
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => setHovered(0)}
            className="focus:outline-none"
          >
            <Star
              className={`w-6 h-6 transition-colors ${
                n <= display
                  ? 'text-yellow-400 fill-yellow-400'
                  : 'text-gray-600 fill-gray-600'
              }`}
            />
          </button>
        ))}
        {rating > 0 && (
          <span className="text-sm text-gray-400 ml-2">
            {['', 'Muy malo', 'Malo', 'Regular', 'Bueno', 'Excelente'][rating]}
          </span>
        )}
      </div>

      <textarea
        rows={2}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Comparte tu experiencia con este seller (opcional)..."
        className="w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500 transition-colors"
      />

      {error && <p className="text-red-400 text-xs">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
      >
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        {loading ? 'Enviando...' : 'Enviar reseña'}
      </button>
    </form>
  )
}
