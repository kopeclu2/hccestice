import { describe, expect, it } from 'vitest'

import { parseSeen } from '@/landing/features/popups/memory'
import {
  isPopupLive,
  pickPopup,
  resolvePopupVariant,
  toPopupView,
  type PopupDoc,
  type PopupTextView,
  type PopupView,
} from '@/landing/features/popups/view/popup'
import type { Media } from '@/payload-types'

const NOW = Date.parse('2026-12-24T12:00:00.000Z')

const view = (overrides: Partial<PopupTextView> = {}): PopupTextView => ({
  variant: 'card',
  id: '1',
  version: 1,
  priority: 0,
  startsAt: null,
  endsAt: null,
  eyebrow: null,
  heading: 'Veselé Vánoce',
  body: null,
  cta: null,
  image: null,
  delayMs: 2000,
  ...overrides,
})

const doc = (overrides: Partial<PopupDoc> = {}): PopupDoc => ({
  id: 7,
  variant: 'card',
  heading: ' Veselé Vánoce ',
  version: 2,
  delaySeconds: 2,
  ...overrides,
})

/** Populované médium, jak ho vrací fetcher s `depth: 1` (jen čtená pole). */
const media = (overrides: Partial<Media> = {}): Media =>
  ({
    id: 3,
    url: '/api/media/file/plakat.jpg',
    alt: 'Plakát',
    width: 1080,
    height: 1350,
    updatedAt: '2026-12-20T10:00:00.000Z',
    ...overrides,
  }) as Media // testu stačí pole, která čte `toPhoto`

/** `toPopupView` s očekávaným výsledkem — test na `null` jde zvlášť. */
const mapped = (overrides: Partial<PopupDoc> = {}): PopupView => {
  const popup = toPopupView(doc(overrides))
  if (!popup) throw new Error('okno se nenamapovalo')
  return popup
}

describe('toPopupView', () => {
  it('ořízne text a prázdná pole mění na null', () => {
    const popup = mapped({ eyebrow: '  ', body: '', ctaLabel: null })
    expect(popup).toMatchObject({
      variant: 'card',
      id: '7',
      version: 2,
      priority: 0,
      heading: 'Veselé Vánoce',
      eyebrow: null,
      body: null,
      cta: null,
      image: null,
      delayMs: 2000,
    })
  })

  it('tlačítko vznikne jen s textem i bezpečnou adresou', () => {
    const cta = (overrides: Partial<PopupDoc>) => {
      const popup = mapped(overrides)
      return popup.variant === 'poster' ? undefined : popup.cta
    }
    expect(cta({ ctaLabel: 'Rozpis', ctaUrl: '/zapasy' })).toEqual({
      label: 'Rozpis',
      href: '/zapasy',
    })
    expect(cta({ ctaLabel: 'Rozpis', ctaUrl: null })).toBeNull()
    expect(cta({ ctaLabel: null, ctaUrl: '/zapasy' })).toBeNull()
    expect(cta({ ctaLabel: 'Klik', ctaUrl: 'javascript:alert(1)' })).toBeNull()
  })

  it('zpoždění drží v rozmezí 1–30 s', () => {
    expect(mapped({ delaySeconds: 0 }).delayMs).toBe(1000)
    expect(mapped({ delaySeconds: 5 }).delayMs).toBe(5000)
    expect(mapped({ delaySeconds: 999 }).delayMs).toBe(30_000)
  })

  it('zachová zvolený vzhled, chybějící vzhled je karta', () => {
    expect(mapped({ variant: 'dark' }).variant).toBe('dark')
    expect(mapped({ variant: 'dark', image: media() })).toMatchObject({
      variant: 'dark',
      image: { url: '/api/media/file/plakat.jpg', alt: 'Plakát' },
    })
    expect(mapped({ variant: 'photo-full', image: media() }).variant).toBe('photo-full')
    expect(mapped({ variant: 'split', image: media() }).variant).toBe('split')
    // Starší data bez sloupce `variant`.
    expect(mapped({ variant: undefined }).variant).toBe('card')
  })

  it('velká fotka a fotka vedle textu bez fotky spadnou na kartu', () => {
    expect(mapped({ variant: 'photo-full', image: null })).toMatchObject({
      variant: 'card',
      image: null,
    })
    expect(mapped({ variant: 'split', image: null }).variant).toBe('card')
    // Médium bez souboru (smazané nebo nepopulované) je totéž co žádné.
    expect(mapped({ variant: 'split', image: media({ url: null }) }).variant).toBe('card')
    expect(mapped({ variant: 'photo-full', image: 3 }).variant).toBe('card')
  })

  it('plakát nese obrázek, popis a odkaz, ne nadpis', () => {
    const popup = mapped({
      variant: 'poster',
      image: media(),
      imageAlt: ' Vánoční turnaj 27. 12. od 10:00 ',
      heading: null,
      ctaLabel: 'skrytý text',
      ctaUrl: '/zapasy',
    })
    expect(popup).toMatchObject({
      variant: 'poster',
      imageAlt: 'Vánoční turnaj 27. 12. od 10:00',
      href: '/zapasy',
      image: { width: 1080, height: 1350 },
    })
    expect(popup).not.toHaveProperty('heading')
  })

  it('plakát bez adresy není odkaz, nebezpečná adresa se zahodí', () => {
    const base = { variant: 'poster' as const, image: media(), imageAlt: 'Plakát turnaje' }
    expect(mapped({ ...base, ctaUrl: null })).toMatchObject({ href: null })
    expect(mapped({ ...base, ctaUrl: 'javascript:alert(1)' })).toMatchObject({ href: null })
  })

  it('plakát bez popisu nebo bez obrázku je karta bez obrázku, bez nadpisu se neukáže', () => {
    // Nadpis zbyl z dřívějšího vzhledu: karta, ale bez plakátu (ořez by rozsekal jeho text).
    expect(mapped({ variant: 'poster', image: media(), imageAlt: '  ' })).toMatchObject({
      variant: 'card',
      heading: 'Veselé Vánoce',
      image: null,
    })
    expect(mapped({ variant: 'poster', image: null, imageAlt: 'Plakát' })).toMatchObject({
      variant: 'card',
      image: null,
    })
    // Typický plakát, kterému zmizel obrázek: nadpis je skrytý a prázdný.
    expect(toPopupView(doc({ variant: 'poster', image: null, heading: null }))).toBeNull()
    expect(
      toPopupView(doc({ variant: 'poster', image: media(), imageAlt: null, heading: '' })),
    ).toBeNull()
  })

  it('okno s textem bez nadpisu se neukáže', () => {
    expect(toPopupView(doc({ heading: '   ' }))).toBeNull()
    expect(toPopupView(doc({ variant: 'dark', heading: null }))).toBeNull()
  })
})

describe('resolvePopupVariant', () => {
  it('fotkové vzhledy potřebují fotku, plakát fotku i popis', () => {
    expect(resolvePopupVariant('photo-full', true, false)).toBe('photo-full')
    expect(resolvePopupVariant('photo-full', false, false)).toBe('card')
    expect(resolvePopupVariant('split', false, true)).toBe('card')
    expect(resolvePopupVariant('poster', true, true)).toBe('poster')
    expect(resolvePopupVariant('poster', true, false)).toBe('card')
    expect(resolvePopupVariant('poster', false, true)).toBe('card')
  })

  it('karta a tmavé okno se bez fotky nemění', () => {
    expect(resolvePopupVariant('card', false, false)).toBe('card')
    expect(resolvePopupVariant('dark', false, false)).toBe('dark')
    expect(resolvePopupVariant(null, false, false)).toBe('card')
  })
})

describe('isPopupLive', () => {
  it('okno bez období je aktuální vždy', () => {
    expect(isPopupLive(view(), NOW)).toBe(true)
  })

  it('respektuje začátek a konec (konec je vyloučený)', () => {
    const popup = view({ startsAt: '2026-12-20T00:00:00.000Z', endsAt: '2027-01-06T00:00:00.000Z' })
    expect(isPopupLive(popup, Date.parse('2026-12-19T23:59:59.000Z'))).toBe(false)
    expect(isPopupLive(popup, Date.parse('2026-12-20T00:00:00.000Z'))).toBe(true)
    expect(isPopupLive(popup, Date.parse('2027-01-05T23:59:59.000Z'))).toBe(true)
    expect(isPopupLive(popup, Date.parse('2027-01-06T00:00:00.000Z'))).toBe(false)
  })

  it('neplatné datum znamená neukazovat', () => {
    expect(isPopupLive(view({ startsAt: 'nesmysl' }), NOW)).toBe(false)
    expect(isPopupLive(view({ endsAt: 'nesmysl' }), NOW)).toBe(false)
  })
})

describe('pickPopup', () => {
  it('bez oken nebo s vypršelými je null', () => {
    expect(pickPopup([], NOW, {})).toBeNull()
    expect(pickPopup([view({ endsAt: '2026-12-01T00:00:00.000Z' })], NOW, {})).toBeNull()
  })

  it('přeskočí okno, které návštěvník ve stejné verzi už viděl', () => {
    const popups = [view({ id: '1', version: 1 })]
    expect(pickPopup(popups, NOW, { '1': 1 })).toBeNull()
  })

  it('vyšší verze ukáže okno znovu', () => {
    const popups = [view({ id: '1', version: 2 })]
    expect(pickPopup(popups, NOW, { '1': 1 })?.id).toBe('1')
  })

  it('vyhrává vyšší priorita, při shodě novější dokument', () => {
    const popups = [
      view({ id: '2', priority: 0 }),
      view({ id: '10', priority: 0 }),
      view({ id: '3', priority: 5 }),
    ]
    expect(pickPopup(popups, NOW, {})?.id).toBe('3')
    expect(pickPopup(popups, NOW, { '3': 1 })?.id).toBe('10')
  })

  it('neukazuje okno mimo období, i když má nejvyšší prioritu', () => {
    const popups = [
      view({ id: '1', priority: 0 }),
      view({ id: '2', priority: 9, startsAt: '2027-02-01T00:00:00.000Z' }),
    ]
    expect(pickPopup(popups, NOW, {})?.id).toBe('1')
  })
})

describe('parseSeen', () => {
  it('prázdný nebo poškozený obsah je prázdná mapa', () => {
    expect(parseSeen(null)).toEqual({})
    expect(parseSeen('')).toEqual({})
    expect(parseSeen('{rozbité')).toEqual({})
    expect(parseSeen('[1,2]')).toEqual({})
    expect(parseSeen('"text"')).toEqual({})
    expect(parseSeen('null')).toEqual({})
  })

  it('zachová jen číselné verze', () => {
    expect(parseSeen('{"1":2,"2":"x","3":null,"4":3}')).toEqual({ '1': 2, '4': 3 })
  })
})
