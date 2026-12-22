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
 * Vzhled „Fotka vedle textu": od `md` fotka vlevo a text vpravo, pod `md`
 * fotka 3:2 nahoře a text pod ní (jako karta).
 *
 * Fotka na širokém displeji nemá vlastní poměr stran, bere si výšku textu
 * (nejméně `min-h-96`), takže stejný obrázek se na mobilu ořízne na šířku
 * a na desktopu na výšku — proto doporučení čtverce s motivem uprostřed.
 * Křížek je na desktopu nad textem, proto mu nadpis od `md` uhýbá.
 */
export function PopupSplit({
  popup,
  image,
  headingId,
  headingAs,
  onClose,
}: PopupTextProps & { image: Photo }) {
  return (
    <div className="relative grid md:min-h-96 md:grid-cols-2">
      <PopupCloseButton onClose={onClose} />

      <div className="relative aspect-3/2 bg-pine md:aspect-auto">
        <PopupBrand floating />
        {/* Ozdobná fotka: význam nese nadpis, čtečka ji přeskočí. */}
        <Image
          alt=""
          className="object-cover"
          fill
          loading="eager"
          sizes="(max-width: 48rem) 92vw, 28rem"
          src={getMediaUrl(image.url, image.updatedAt)}
        />
      </div>

      <div className="flex flex-col justify-center p-6 md:p-8 lg:p-10">
        <div className="md:pr-10">
          <PopupHeading headingAs={headingAs} headingId={headingId} popup={popup} tone="light" />
        </div>
        <PopupBody body={popup.body} className="text-ink-soft" />
        <PopupCta cta={popup.cta} onClose={onClose} variant="dark" />
      </div>
    </div>
  )
}
