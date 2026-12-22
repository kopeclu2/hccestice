import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import type { PopupPosterView } from '@/landing/features/popups/view/popup'
import { getMediaUrl } from '@/lib/getMediaUrl'

import { externalLinkProps, isInternalHref, PopupCloseButton } from './PopupParts'

/** Plakát na šířku dostane širší okno (viz `popupFrameClassName`). */
export const isLandscapePoster = (popup: PopupPosterView): boolean =>
  popup.image.width > popup.image.height

/**
 * Vzhled „Hotový plakát": celé okno je jeden obrázek, který už nese grafiku
 * i text (např. z Canvy). Neořezává se, kreslí se v původním poměru stran.
 *
 * Obrázek nese význam, takže má `alt` z pole `imageAlt` (u ostatních vzhledů
 * je fotka ozdobná). S vyplněnou adresou je celý obrázek odkaz a jeho `alt`
 * je zároveň textem odkazu.
 */
export function PopupPoster({ popup, onClose }: { popup: PopupPosterView; onClose?: () => void }) {
  const { image, imageAlt, href } = popup

  const picture = (
    <Image
      alt={imageAlt}
      className="block h-auto w-full"
      height={image.height}
      loading="eager"
      sizes={
        isLandscapePoster(popup)
          ? '(max-width: 46rem) 92vw, 42rem'
          : '(max-width: 30rem) 92vw, 28rem'
      }
      src={getMediaUrl(image.url, image.updatedAt)}
      width={image.width}
    />
  )

  const linkClassName =
    'block rounded-section focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime'

  return (
    <div className="relative">
      <PopupCloseButton onClose={onClose} tone="glass" />
      {!href ? (
        picture
      ) : isInternalHref(href) ? (
        <Link className={linkClassName} href={href} onClick={onClose}>
          {picture}
        </Link>
      ) : (
        <a className={linkClassName} href={href} onClick={onClose} {...externalLinkProps(href)}>
          {picture}
        </a>
      )}
    </div>
  )
}
