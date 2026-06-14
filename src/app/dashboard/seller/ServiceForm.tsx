'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Category, Service } from '@/lib/types'
import { Loader2, Plus, X } from 'lucide-react'

interface Props {
  sellerId: string
  categories: Category[]
  service?: Service // if provided → edit mode
}

export default function ServiceForm({ sellerId, categories, service }: Props) {
  const editing = !!service
  const router = useRouter()
  const supabase = createClient()

  const [title, setTitle] = useState(service?.title ?? '')
  const [description, setDescription] = useState(service?.description ?? '')
  const [category, setCategory] = useState(service?.category ?? '')
  const [priceUsd, setPriceUsd] = useState(service?.price_usd?.toString() ?? '')
  const [deliveryDays, setDeliveryDays] = useState(service?.delivery_days?.toString() ?? '7')
  const [demoUrl, setDemoUrl] = useState(service?.demo_url ?? '')
  const [thumbnailUrl, setThumbnailUrl] = useState(service?.thumbnail_url ?? '')
  const [features, setFeatures] = useState<string[]>(service?.features ?? [])
  const [featureInput, setFeatureInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const addFeature = () => {
    const f = featureInput.trim()
    if (f) {
      setFeatures((prev) => [...prev, f])
      setFeatureInput('')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const payload = {
      seller_id: sellerId,
      title,
      description,
      category: category || null,
      price_usd: parseFloat(priceUsd),
      delivery_days: parseInt(deliveryDays),
      demo_url: demoUrl,
      thumbnail_url: thumbnailUrl,
      features,
    }

    let err
    if (editing && service) {
      const res = await supabase.from('services').update(payload).eq('id', service.id)
      err = res.error
    } else {
      const res = await supabase.from('services').insert({ ...payload, is_active: true })
      err = res.error
    }

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    router.push('/dashboard/seller?tab=services')
    router.refresh()
  }

  const inputClass =
    'w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500 transition-colors'

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm text-gray-300 mb-1.5">Título del servicio *</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej: Desarrollo de sitio vitrina en Next.js"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1.5">Descripción *</label>
        <textarea
          rows={5}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe qué incluye tu servicio, tecnologías que usas, proceso de trabajo..."
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-300 mb-1.5">Precio (USD) *</label>
          <input
            type="number"
            required
            min="1"
            step="0.01"
            value={priceUsd}
            onChange={(e) => setPriceUsd(e.target.value)}
            placeholder="199"
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm text-gray-300 mb-1.5">Días de entrega *</label>
          <input
            type="number"
            required
            min="1"
            value={deliveryDays}
            onChange={(e) => setDeliveryDays(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1.5">Categoría</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={`${inputClass} appearance-none`}
        >
          <option value="">Sin categoría</option>
          {categories.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.icon} {cat.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1.5">URL de thumbnail</label>
        <input
          type="url"
          value={thumbnailUrl}
          onChange={(e) => setThumbnailUrl(e.target.value)}
          placeholder="https://..."
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1.5">URL de demo</label>
        <input
          type="url"
          value={demoUrl}
          onChange={(e) => setDemoUrl(e.target.value)}
          placeholder="https://demo.misitio.com"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1.5">
          ¿Qué incluye? (features)
        </label>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={featureInput}
            onChange={(e) => setFeatureInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addFeature()
              }
            }}
            placeholder="Ej: Diseño responsive mobile-first"
            className={inputClass}
          />
          <button
            type="button"
            onClick={addFeature}
            className="p-2.5 bg-[#252525] hover:bg-[#2f2f2f] rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        {features.length > 0 && (
          <ul className="space-y-1.5">
            {features.map((f, i) => (
              <li
                key={i}
                className="flex items-center gap-2 bg-[#1a1a1a] text-sm text-gray-300 px-3 py-1.5 rounded-lg"
              >
                <span className="flex-1">{f}</span>
                <button
                  type="button"
                  onClick={() => setFeatures((prev) => prev.filter((_, j) => j !== i))}
                  className="text-gray-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? 'Guardando...' : editing ? 'Guardar cambios' : 'Publicar servicio'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="text-gray-400 hover:text-white px-6 py-2.5 rounded-xl border border-[#2a2a2a] hover:border-[#3a3a3a] transition-colors"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}
