import React from 'react'

import type { PopupView } from '@/landing/features/popups/view/popup'
import { cn } from '@/lib/utils'

import { PopupCard } from './PopupCard'
import { PopupDark } from './PopupDark'
import { PopupPhotoFull } from './PopupPhotoFull'
import { PopupPoster, isLandscapePoster } from './PopupPoster'
import { PopupSplit } from './PopupSplit'

/**
 * Obsah vyskakovacího okna podle vzhledu. Čistě prezentační, nezávisí na
 * `<dialog>`: vykresluje ho `PopupModal` i statický katalog
 * `/vzory/vyskakovaci-okna`.
 *
 * Vzhled vybírá už mapování (`toPopupView` → `resolvePopupVariant`). Tady je
 * jen pojistka pro data, která mapováním neprošla (ruční view v katalogu):
 * „Velká fotka" a „Fotka vedle textu" bez fotky se vykreslí jako karta.
 */
export function PopupContent({
  popup,
  headingId,
  headingAs,
  onClose,
}: {
  popup: PopupView
  headingId: string
  headingAs?: 'h2' | 'h3'
  onClose?: () => void
}) {
  if (popup.variant === 'poster') return <PopupPoster onClose={onClose} popup={popup} />

  const props = { headingAs, headingId, onClose, popup }
  const { image } = popup

  switch (popup.variant) {
    case 'photo-full':
      return image ? <PopupPhotoFull {...props} image={image} /> : <PopupCard {...props} />
    case 'split':
      return image ? <PopupSplit {...props} image={image} /> : <PopupCard {...props} />
    case 'dark':
      return <PopupDark {...props} />
    default:
      return <PopupCard {...props} />
  }
}

/**
 * Rámeček okna: šířka, podklad, barva textu a zaoblení. Sdílí ho `<dialog>`
 * i karta v katalogu, aby náhled odpovídal skutečnému oknu.
 */
export function popupFrameClassName(popup: PopupView): string {
  const base = 'w-11/12 rounded-section'
  switch (popup.variant) {
    case 'poster':
      return cn(base, 'bg-pine-deep', isLandscapePoster(popup) ? 'max-w-2xl' : 'max-w-md')
    case 'photo-full':
      return popup.image
        ? cn(base, 'max-w-lg bg-pine-deep text-on-contrast')
        : cn(base, 'max-w-xl bg-surface text-ink')
    case 'split':
      return popup.image
        ? cn(base, 'max-w-xl bg-surface text-ink md:max-w-4xl')
        : cn(base, 'max-w-xl bg-surface text-ink')
    case 'dark':
      return cn(base, 'max-w-xl bg-contrast text-on-contrast')
    default:
      return cn(base, 'max-w-xl bg-surface text-ink')
  }
}

/**
 * Přístupné jméno dialogu. Vzhledy s textem odkazují na nadpis, plakát nadpis
 * nemá, takže jménem je popis obrázku.
 */
export function popupLabelProps(
  popup: PopupView,
  headingId: string,
): { 'aria-label': string } | { 'aria-labelledby': string } {
  return popup.variant === 'poster'
    ? { 'aria-label': popup.imageAlt }
    : { 'aria-labelledby': headingId }
}
