import Image from 'next/image'
import React from 'react'

import { getMediaUrl } from '@/lib/getMediaUrl'
import { cn } from '@/lib/utils'

import {
  PopupBody,
  PopupBrand,
  PopupCloseButton,
  PopupCta,
  PopupHeading,
  type PopupTextProps,
} from './PopupParts'

/**
 * Vzhled „Karta" (výchozí): volitelná fotka 3:2 nahoře, pod ní text
 * a tlačítko. Je zároveň náhradou za vzhledy, kterým chybí fotka.
 */
export function PopupCard({ popup, headingId, headingAs, onClose }: PopupTextProps) {
  const { image } = popup

  return (
    <div className="relative">
      <PopupCloseButton onClose={onClose} />

      {image && (
        <div className="relative aspect-3/2 bg-pine">
          <PopupBrand floating />
          {/* Ozdobná fotka: význam nese nadpis, čtečka ji přeskočí. */}
          <Image
            alt=""
            className="object-cover"
            fill
            loading="eager"
            sizes="(max-width: 36rem) 92vw, 36rem"
            src={getMediaUrl(image.url, image.updatedAt)}
          />
        </div>
      )}

      {/* Bez fotky stojí křížek přímo v textu — nadpis mu uhne. */}
      <div className="p-6 md:p-8">
        {!image && <PopupBrand />}
        <div className={cn(!image && 'pr-12')}>
          <PopupHeading headingAs={headingAs} headingId={headingId} popup={popup} tone="light" />
        </div>
        <PopupBody body={popup.body} className="text-ink-soft" />
        <PopupCta cta={popup.cta} onClose={onClose} variant="dark" />
      </div>
    </div>
  )
}
