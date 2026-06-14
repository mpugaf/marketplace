'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'
import { Loader2, Plus, X } from 'lucide-react'

interface Props {
  profile: Profile
}

export default function SellerProfileForm({ profile }: Props) {
  const [name, setName] = useState(profile.name)
  const [bio, setBio] = useState(profile.bio)
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url)
  const [portfolioUrl, setPortfolioUrl] = useState(profile.portfolio_url)
  const [stack, setStack] = useState<string[]>(profile.stack ?? [])
  const [stackInput, setStackInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const addTech = () => {
    const t = stackInput.trim()
    if (t && !stack.includes(t)) {
      setStack((prev) => [...prev, t])
      setStackInput('')
    }
  }

  const removeTech = (tech: string) => setStack((prev) => prev.filter((t) => t !== tech))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(false)

    const { error: err } = await supabase
      .from('profiles')
      .update({ name, bio, avatar_url: avatarUrl, portfolio_url: portfolioUrl, stack })
      .eq('id', profile.id)

    if (err) {
      setError(err.message)
    } else {
      setSuccess(true)
      router.refresh()
    }
    setLoading(false)
  }

  const inputClass =
    'w-full bg-[#0f0f0f] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500 transition-colors'

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-5">
      <div>
        <label className="block text-sm text-gray-300 mb-1.5">Nombre</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1.5">Bio</label>
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Cuéntanos sobre ti y tu experiencia..."
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1.5">URL de avatar</label>
        <input
          type="url"
          value={avatarUrl}
          onChange={(e) => setAvatarUrl(e.target.value)}
          placeholder="https://..."
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1.5">URL de portafolio</label>
        <input
          type="url"
          value={portfolioUrl}
          onChange={(e) => setPortfolioUrl(e.target.value)}
          placeholder="https://miportafolio.com"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm text-gray-300 mb-1.5">Stack tecnológico</label>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={stackInput}
            onChange={(e) => setStackInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addTech()
              }
            }}
            placeholder="React, Node.js, Python..."
            className={inputClass}
          />
          <button
            type="button"
            onClick={addTech}
            className="p-2.5 bg-brand-600 hover:bg-brand-500 rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        {stack.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {stack.map((tech) => (
              <span
                key={tech}
                className="inline-flex items-center gap-1 bg-[#252525] text-gray-300 text-xs px-2.5 py-1 rounded-lg"
              >
                {tech}
                <button
                  type="button"
                  onClick={() => removeTech(tech)}
                  className="text-gray-500 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 text-red-400 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2 text-green-400 text-sm">
          Perfil actualizado correctamente
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors"
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {loading ? 'Guardando...' : 'Guardar cambios'}
      </button>
    </form>
  )
}
