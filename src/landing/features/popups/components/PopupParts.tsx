import { XIcon } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { Button } from '@/components/ui/button'
import type { PopupTextView } from '@/landing/features/popups/view/popup'
import { DotEyebrow } from '@/landing/ui/DotEyebrow'
import { CardTitle } from '@/landing/ui/Heading'
import { Eyebrow } from '@/landing/ui/Kicker'
import { CLUB_LOGO_IMAGE, CLUB_NAME } from '@/lib/club'
import { cn } from '@/lib/utils'

/**
 * Díly sdílené vzhledy vyskakovacího okna. Bez hooků a bez `'use client'`:
 * používá je klientský `PopupModal` i serverový katalog `/vzory/vyskakovaci-okna`.
 *
 * `onClose` chybí v katalogu — tam se nic nezavírá a funkce by se ze Server
 * Componenty do klientského `Link` ani předat nedala.
 */

/** Props společné všem vzhledům s nadpisem. */
export type PopupTextProps = {
  popup: PopupTextView
  /** `id` nadpisu pro `aria-labelledby` dialogu. */
  headingId: string
  /** V dialogu `h2`, v katalogu pod nadpisem sekce `h3`. */
  headingAs?: 'h2' | 'h3'
  onClose?: () => void
}

/** Interní cesta, ne protokolově relativní `//host`. */
export const isInternalHref = (href: string): boolean => /^(\/(?!\/)|#)/.test(href)

/** Cizí web se otevře v novém panelu, aby návštěvník o stránku klubu nepřišel. */
export const externalLinkProps = (href: string) =>
  href.startsWith('http') ? { rel: 'noopener noreferrer', target: '_blank' } : {}

/**
 * Křížek v rohu, 44 × 44 px. `light` je bílé kolečko na světlé kartě nebo
 * přes fotku nahoře, `glass` skleněné tlačítko na tmavé ploše a přes fotku:
 * tmavý podklad `pine-deep` drží bílou ikonu čitelnou i nad světlým nebem.
 */
export function PopupCloseButton({
  onClose,
  tone = 'light',
}: {
  onClose?: () => void
  tone?: 'light' | 'glass'
}) {
  return (
    <button
      aria-label="Zavřít"
      className={cn(
        'absolute top-3 right-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full transition-colors',
        tone === 'light'
          ? 'bg-surface/90 text-ink hover:bg-lime'
          : 'border border-on-contrast-line bg-pine-deep/55 text-on-contrast backdrop-blur-md hover:bg-pine-deep/85',
      )}
      onClick={onClose}
      type="button"
    >
      <XIcon aria-hidden className="size-5" />
    </button>
  )
}

/**
 * Známka klubu (logo a název) v rohu okna. Je to originál `CLUB_LOGO_IMAGE`,
 * ne obrázek ze správce: okno je „od klubu", ať správce nahraje cokoli.
 * Bílá pilulka drží čitelnost nad jakoukoli fotkou i na tmavé ploše.
 * `floating` ji položí do levého horního rohu přes fotku (vedle křížku),
 * jinak stojí v toku nad nadpisem. Logo je ozdobné (název je vedle něj
 * v textu), proto prázdné `alt`.
 */
export function PopupBrand({ floating = false }: { floating?: boolean }) {
  return (
    <div
      className={cn(
        'flex w-fit items-center gap-2 rounded-full bg-surface py-1.5 pr-3.5 pl-1.5 shadow-sm',
        floating ? 'absolute top-3 left-3 z-10' : 'mb-4',
      )}
    >
      <Image alt="" height={32} src={CLUB_LOGO_IMAGE} width={32} />
      <span className="text-sm leading-none font-bold tracking-tight text-ink">{CLUB_NAME}</span>
    </div>
  )
}

/**
 * Drobný nadpis a nadpis. Na tmavém (`dark`) má drobný nadpis lime tečku
 * (`DotEyebrow`), na světlém je klubově zelený.
 */
export function PopupHeading({
  popup,
  headingId,
  headingAs = 'h2',
  tone,
  className,
}: Pick<PopupTextProps, 'popup' | 'headingId' | 'headingAs'> & {
  tone: 'light' | 'dark'
  className?: string
}) {
  return (
    <>
      {popup.eyebrow &&
        (tone === 'dark' ? (
          <DotEyebrow>{popup.eyebrow}</DotEyebrow>
        ) : (
          <Eyebrow tone="club-dark">{popup.eyebrow}</Eyebrow>
        ))}
      <CardTitle
        as={headingAs}
        className={cn(popup.eyebrow && (tone === 'dark' ? 'mt-3' : 'mt-2'), className)}
        id={headingId}
        size="lg"
      >
        {popup.heading}
      </CardTitle>
    </>
  )
}

/** Text okna; odstavce odděluje prázdný řádek, jednoduché odřádkování zůstává. */
export function PopupBody({ body, className }: { body: string | null; className?: string }) {
  if (!body) return null
  return (
    <div className={cn('mt-4 space-y-3 text-sm leading-copy text-pretty md:text-base', className)}>
      {body.split(/\n{2,}/).map((paragraph, index) => (
        <p className="whitespace-pre-line" key={index}>
          {paragraph}
        </p>
      ))}
    </div>
  )
}

/** Tlačítko okna. Kliknutí okno zavře, aby po návratu zpět nezůstalo otevřené. */
export function PopupCta({
  cta,
  onClose,
  variant,
}: {
  cta: PopupTextView['cta']
  onClose?: () => void
  /** `dark` na světlé ploše, `lime` na tmavé a přes fotku. */
  variant: 'dark' | 'lime'
}) {
  if (!cta) return null
  return (
    <div className="mt-6">
      <Button asChild size="md" variant={variant} withArrow>
        {isInternalHref(cta.href) ? (
          <Link href={cta.href} onClick={onClose}>
            {cta.label}
          </Link>
        ) : (
          <a href={cta.href} onClick={onClose} {...externalLinkProps(cta.href)}>
            {cta.label}
          </a>
        )}
      </Button>
    </div>
  )
}
