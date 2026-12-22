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
 * Vzhled „Tmavé okno": panel `bg-contrast` jako nejbližší zápas, drobný
 * nadpis s lime tečkou a lime tlačítko.
 *
 * Fotka je volitelná a jen jako nálada: nízký pruh nahoře, který se
 * přechodem rozpustí do plochy panelu. Text proto stojí vždy na plné
 * `contrast` ploše a kontrast nezávisí na tom, co správce nahraje
 * (bílá ~18:1, `on-contrast-soft` ~11:1, lime ~9:1).
 */
export function PopupDark({ popup, headingId, headingAs, onClose }: PopupTextProps) {
  const { image } = popup

  return (
    <div className="relative">
      <PopupCloseButton onClose={onClose} tone="glass" />
      {image && <PopupBrand floating />}

      {image && (
        <div aria-hidden className="relative h-36 md:h-44">
          <Image
            alt=""
            className="object-cover"
            fill
            loading="eager"
            sizes="(max-width: 36rem) 92vw, 36rem"
            src={getMediaUrl(image.url, image.updatedAt)}
          />
          <div className="absolute inset-0 bg-linear-to-b from-contrast/20 to-contrast" />
        </div>
      )}

      <div className={cn('relative p-6 md:p-8', image && 'pt-2 md:pt-3')}>
        {!image && <PopupBrand />}
        <div className={cn(!image && 'pr-12')}>
          <PopupHeading
            className="text-on-contrast"
            headingAs={headingAs}
            headingId={headingId}
            popup={popup}
            tone="dark"
          />
        </div>
        <PopupBody body={popup.body} className="text-on-contrast-soft" />
        <PopupCta cta={popup.cta} onClose={onClose} variant="lime" />
      </div>
    </div>
  )
}
