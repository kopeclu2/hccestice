import { uploadToPhoto } from '@/landing/lib/media'
import type { Photo } from '@/landing/types'
import { isSafeLinkUrl } from '@/lib/linkUrl'
import type { Popup } from '@/payload-types'

/** Pole dokumentu `popups`, která mapování čte (shodně se `select` ve fetcheru). */
export type PopupDoc = Pick<
  Popup,
  | 'id'
  | 'variant'
  | 'startsAt'
  | 'endsAt'
  | 'image'
  | 'imageAlt'
  | 'eyebrow'
  | 'heading'
  | 'body'
  | 'ctaLabel'
  | 'ctaUrl'
  | 'priority'
  | 'version'
  | 'delaySeconds'
>

/** Vzhled okna, jak ho volí správce v adminu. */
export type PopupVariant = NonNullable<Popup['variant']>

/** Vzhledy, které stojí na nadpisu a textu (všechno kromě plakátu). */
export type PopupTextVariant = Exclude<PopupVariant, 'poster'>

/** Společné pro všechny vzhledy: výběr okna a načasování. */
type PopupBase = {
  id: string
  /** Zavřené okno se ukáže znovu, až když se verze zvýší nad zapamatovanou. */
  version: number
  priority: number
  /** ISO, `null` = bez začátku. Porovnává se až v prohlížeči (`isPopupLive`). */
  startsAt: string | null
  /** ISO, `null` = bez konce. */
  endsAt: string | null
  /** Zpoždění zobrazení v ms. */
  delayMs: number
}

/**
 * Okno s nadpisem a textem. Fotka je ozdobná (`alt=""`), význam nese nadpis.
 * `photo-full` a `split` mají fotku vždy — bez ní je mapování přepne na `card`.
 */
export type PopupTextView = PopupBase & {
  variant: PopupTextVariant
  eyebrow: string | null
  heading: string
  body: string | null
  cta: { label: string; href: string } | null
  image: Photo | null
}

/**
 * Hotový plakát: celý obsah je obrázek, význam nese `imageAlt`.
 * `href` udělá z obrázku odkaz.
 */
export type PopupPosterView = PopupBase & {
  variant: 'poster'
  image: Photo
  imageAlt: string
  href: string | null
}

/** Okno připravené pro klienta. Musí jít serializovat (cache i RSC props). */
export type PopupView = PopupTextView | PopupPosterView

/** Verze, ve které návštěvník okno naposledy viděl: `{ [id okna]: verze }`. */
export type SeenPopups = Record<string, number>

const MIN_DELAY_S = 1
const MAX_DELAY_S = 30
const DEFAULT_DELAY_S = 2

/** Vzhledy, které bez fotky nemají co ukázat a spadnou na kartu. */
const PHOTO_VARIANTS: ReadonlySet<PopupVariant> = new Set(['photo-full', 'split'])

/** Prázdný text z CMS (`''`, mezery) se chová jako nevyplněný. */
const text = (value: string | null | undefined): string | null => value?.trim() || null

/** Bezpečná adresa odkazu, jinak `null` (`javascript:` a spol. se zahodí). */
const safeHref = (value: string | null | undefined): string | null => {
  const href = text(value)
  return href && isSafeLinkUrl(href) ? href : null
}

/**
 * Vzhled, který se opravdu vykreslí. Validace kolekce hlídá totéž, ale seed,
 * starší data a smazaná média (`image` → `null`) jdou mimo formulář:
 *
 * - `photo-full` a `split` bez fotky → `card` (bez fotky),
 * - `poster` bez obrázku nebo bez popisu → `card` **bez** obrázku. Plakát má
 *   text zapečený v obrázku, takže ořez do fotky karty by ho rozsekal, a bez
 *   popisu by ho čtečka obrazovky nepřečetla.
 */
export function resolvePopupVariant(
  variant: PopupVariant | null | undefined,
  hasImage: boolean,
  hasImageAlt: boolean,
): PopupVariant {
  const requested = variant ?? 'card'
  if (requested === 'poster') return hasImage && hasImageAlt ? 'poster' : 'card'
  if (PHOTO_VARIANTS.has(requested) && !hasImage) return 'card'
  return requested
}

/**
 * Dokument kolekce `popups` → okno pro klienta, nebo `null`, když okno nemá
 * co ukázat. Čistá funkce bez I/O.
 *
 * `null` dostane okno bez nadpisu, které neskončí jako plakát — typicky plakát,
 * kterému zmizel obrázek (nadpis je u plakátu skrytý, takže většinou prázdný).
 * Prázdná karta s křížkem by byla horší než žádné okno.
 *
 * Tlačítko se bere jen s textem **i** bezpečnou adresou. Zpoždění je od
 * jedné sekundy: cookie lišta se vykresluje asynchronně po mountu a okno
 * musí vědět, jestli ji má počkat.
 */
export function toPopupView(doc: PopupDoc): PopupView | null {
  const delay = doc.delaySeconds ?? DEFAULT_DELAY_S
  const base: PopupBase = {
    id: String(doc.id),
    version: doc.version ?? 1,
    priority: doc.priority ?? 0,
    startsAt: doc.startsAt ?? null,
    endsAt: doc.endsAt ?? null,
    delayMs: Math.min(Math.max(delay, MIN_DELAY_S), MAX_DELAY_S) * 1000,
  }

  // Médium bez souboru (prázdné `url`) je pro web totéž co žádné.
  const uploaded = uploadToPhoto(doc.image)
  const image = uploaded?.url ? uploaded : null
  const imageAlt = text(doc.imageAlt)
  const variant = resolvePopupVariant(doc.variant, Boolean(image), Boolean(imageAlt))

  if (variant === 'poster' && image && imageAlt) {
    return { ...base, variant, image, imageAlt, href: safeHref(doc.ctaUrl) }
  }

  const heading = text(doc.heading)
  if (!heading || variant === 'poster') return null

  const label = text(doc.ctaLabel)
  const href = safeHref(doc.ctaUrl)

  return {
    ...base,
    variant,
    eyebrow: text(doc.eyebrow),
    heading,
    body: text(doc.body),
    cta: label && href ? { label, href } : null,
    // Plakát spadlý na kartu svůj obrázek nedědí (viz `resolvePopupVariant`).
    image: doc.variant === 'poster' ? null : image,
  }
}

/** Okno je v nastaveném období. Neplatné datum znamená „neukazovat". */
export function isPopupLive(popup: PopupView, nowMs: number): boolean {
  const started = popup.startsAt === null || Date.parse(popup.startsAt) <= nowMs
  const notEnded = popup.endsAt === null || Date.parse(popup.endsAt) > nowMs
  return started && notEnded
}

/**
 * Které okno se má ukázat, nebo `null`. Bere aktuální okna, která návštěvník
 * ve stejné (nebo novější) verzi ještě neviděl; z nich vyhrává vyšší
 * `priority`, při shodě novější dokument (vyšší id).
 */
export function pickPopup(
  popups: readonly PopupView[],
  nowMs: number,
  seen: SeenPopups,
): PopupView | null {
  const candidates = popups
    .filter((popup) => isPopupLive(popup, nowMs) && (seen[popup.id] ?? 0) < popup.version)
    .sort(
      (a, b) => b.priority - a.priority || b.id.localeCompare(a.id, undefined, { numeric: true }),
    )
  return candidates[0] ?? null
}
