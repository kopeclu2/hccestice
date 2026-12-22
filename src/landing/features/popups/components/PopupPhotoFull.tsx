import Image from 'next/image'
import React from 'react'

import type { Photo } from '@/landing/types'
import { getMediaUrl } from '@/lib/getMediaUrl'

import {
  PopupBody,
  PopupBrand,
  PopupCloseButton,
  PopupCta,
  PopupHeading,
  type PopupTextProps,
} from './PopupParts'

/**
 * Vzhled „Velká fotka": celé okno je fotografie 4:5, nadpis, text a tlačítko
 * leží přes její spodní část na přechodu do `pine-deep`.
 *
 * Fotka i obsah sdílí jednu buňku mřížky: prázdná buňka drží poměr stran
 * a obsah sedí dole (`self-end`). Pod `sm` je okno vyšší (2:3 místo 4:5):
 * na 390px telefonu je 4:5 vysoké jen ~450 px a přání o pár větách by
 * fotku zakrylo celou (ověřeno screenshotem); fotka 4:5 se tam jen mírně
 * ořízne po stranách. Když je text delší, než se do
 * spodku fotky vejde, řádek mřížky naroste a fotka (`fill`) se roztáhne s ním
 * — nic se neořízne ani nepřeteče.
 *
 * Čitelnost: pod textem je přechod plně krycí od spodního okraje do poloviny
 * bloku a v horní části textu ještě 85 %, takže bílý text drží kontrast
 * i nad bílou fotkou (sníh, led). Horní přechod je pod skleněným křížkem.
 */
export function PopupPhotoFull({
  popup,
  image,
  headingId,
  headingAs,
  onClose,
}: PopupTextProps & { image: Photo }) {
  return (
    <div className="relative grid">
      {/* Ozdobná fotka: význam nese nadpis, čtečka ji přeskočí. */}
      <Image
        alt=""
        className="object-cover"
        fill
        loading="eager"
        sizes="(max-width: 35rem) 92vw, 32rem"
        src={getMediaUrl(image.url, image.updatedAt)}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b from-pine-deep/60 to-transparent"
      />
      <PopupCloseButton onClose={onClose} tone="glass" />
      <PopupBrand floating />

      <div aria-hidden className="col-start-1 row-start-1 aspect-2/3 sm:aspect-4/5" />
      <div className="relative col-start-1 row-start-1 self-end bg-linear-to-t from-pine-deep from-50% via-pine-deep/85 via-75% to-transparent px-6 pt-20 pb-6 md:px-8 md:pt-28 md:pb-8">
        <PopupHeading
          className="text-on-contrast text-shadow-photo"
          headingAs={headingAs}
          headingId={headingId}
          popup={popup}
          tone="dark"
        />
        <PopupBody body={popup.body} className="text-on-contrast-strong" />
        <PopupCta cta={popup.cta} onClose={onClose} variant="lime" />
      </div>
    </div>
  )
}
