import Link from 'next/link'
import Image from 'next/image'
import type { ServiceWithSeller } from '@/lib/types'
import { formatUSD, getInitials } from '@/lib/utils'
import StarRating from './StarRating'
import { Clock } from 'lucide-react'

interface Props {
  service: ServiceWithSeller
}

export default function ServiceCard({ service }: Props) {
  const { seller, category_info } = service

  return (
    <Link href={`/services/${service.id}`} className="group block">
      <article className="bg-[#171717] rounded-xl border border-[#2a2a2a] overflow-hidden hover:border-brand-500/40 transition-all duration-200 hover:shadow-lg hover:shadow-brand-500/5 h-full flex flex-col">
        {/* Thumbnail */}
        <div className="aspect-video bg-[#1e1e1e] relative overflow-hidden flex-shrink-0">
          {service.thumbnail_url ? (
            <Image
              src={service.thumbnail_url}
              alt={service.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-5xl opacity-60">
                {category_info?.icon ?? '🖥️'}
              </span>
            </div>
          )}
          {/* Category badge */}
          <div className="absolute top-2 left-2">
            <span className="bg-brand-600/90 text-white text-[10px] font-medium px-2 py-0.5 rounded-md backdrop-blur-sm">
              {category_info?.icon} {category_info?.label ?? service.category}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col flex-1">
          <h3 className="font-semibold text-white text-sm line-clamp-2 mb-3 group-hover:text-brand-400 transition-colors leading-snug">
            {service.title}
          </h3>

          {/* Seller row */}
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-full bg-brand-600 flex items-center justify-center text-[10px] font-bold overflow-hidden flex-shrink-0">
              {seller.avatar_url ? (
                <Image
                  src={seller.avatar_url}
                  alt={seller.name}
                  width={24}
                  height={24}
                  className="object-cover"
                />
              ) : (
                getInitials(seller.name || '?')
              )}
            </div>
            <span className="text-gray-400 text-xs truncate">{seller.name}</span>
            {seller.rating_avg > 0 && (
              <div className="flex items-center gap-1 ml-auto flex-shrink-0">
                <StarRating rating={seller.rating_avg} size="sm" />
                <span className="text-gray-400 text-[10px]">
                  {Number(seller.rating_avg).toFixed(1)}
                </span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-end justify-between mt-auto pt-3 border-t border-[#2a2a2a]">
            <div>
              <p className="text-[10px] text-gray-500 uppercase tracking-wide">Desde</p>
              <p className="text-lg font-bold text-white">
                {formatUSD(service.price_usd)}
              </p>
            </div>
            <div className="flex items-center gap-1 text-gray-500 text-xs">
              <Clock className="w-3.5 h-3.5" />
              <span>{service.delivery_days}d</span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  )
}
