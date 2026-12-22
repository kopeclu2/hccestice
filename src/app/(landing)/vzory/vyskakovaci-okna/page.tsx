import type { Metadata } from 'next'
import React from 'react'

import {
  PopupContent,
  popupFrameClassName,
} from '@/landing/features/popups/components/PopupContent'
import type {
  PopupPosterView,
  PopupTextView,
  PopupView,
} from '@/landing/features/popups/view/popup'
import { SubpageShell } from '@/landing/layout/SubpageShell'
import type { Photo } from '@/landing/types'
import { CardTitle, PageTitle } from '@/landing/ui/Heading'
import { Eyebrow, Kicker } from '@/landing/ui/Kicker'
import { brandTitle } from '@/lib/brandTitle'
import { cn } from '@/lib/utils'

/**
 * Interní katalog vzhledů vyskakovacího okna homepage (kolekce `popups`,
 * pole „Vzhled okna"). Všechny vzhledy vedle sebe nad ukázkovými daty, aby
 * si správce vybral očima, ne podle názvu v selectu.
 *
 * Okna jsou statická: bez `<dialog>`, bez paměti a bez čekání na cookie
 * lištu, takže křížek a tlačítka tady nic nezavírají. Kreslí je tytéž
 * komponenty jako na homepage (`PopupContent`, `popupFrameClassName`).
 *
 * Obrázky jsou vygenerované placeholdery v `public/vzory/`, ne produkční
 * média: katalog funguje i lokálně a nezávisí na tom, co je v knihovně.
 * Ukázková fotka je dole záměrně světlá (led) — nejhorší případ pro bílý
 * text přes fotku.
 */
export const revalidate = 600

const PHOTO: Photo = {
  url: '/vzory/vyskakovaci-okno-foto.jpg',
  alt: '',
  width: 1200,
  height: 1500,
}

const POSTER_IMAGE: Photo = {
  url: '/vzory/vyskakovaci-okno-plakat.jpg',
  alt: '',
  width: 1080,
  height: 1350,
}

const BASE = {
  version: 1,
  priority: 0,
  startsAt: null,
  endsAt: null,
  delayMs: 2000,
} as const

const TEXT: Omit<PopupTextView, 'id' | 'variant' | 'image'> = {
  ...BASE,
  eyebrow: 'Vánoce 2026',
  heading: 'Veselé Vánoce a šťastný nový rok!',
  body: 'Děkujeme, že nám fandíte v hale i na dálku. Přejeme klidné svátky a v novém roce se těšíme na viděnou na ledě.\n\nHC Čestice',
  cta: { label: 'Rozpis zápasů', href: '/zapasy' },
}

const POSTER: PopupPosterView = {
  ...BASE,
  id: 'poster',
  variant: 'poster',
  image: POSTER_IMAGE,
  imageAlt: 'Vánoční turnaj HC Čestice, 27. 12. 2026 od 10:00 na zimním stadionu, vstup zdarma.',
  href: '/zapasy',
}

type Sample = {
  popup: PopupView
  /** Název, jak ho správce vidí v adminu. */
  label: string
  value: string
  note: string
  photoHint: string
  wide?: boolean
}

const SAMPLES: Sample[] = [
  {
    popup: { ...TEXT, id: 'card', variant: 'card', image: PHOTO },
    label: 'Karta — fotka nahoře, text pod ní',
    value: 'card',
    note: 'Výchozí vzhled. Univerzální: přání, pozvánka, oznámení.',
    photoHint: 'Fotka volitelná, na šířku 3:2.',
  },
  {
    popup: { ...TEXT, id: 'card-bare', variant: 'card', image: null },
    label: 'Karta bez fotky',
    value: 'card',
    note: 'Totéž bez fotky. Takhle se ukáže i „Velká fotka" nebo „Fotka vedle textu", když fotku nenahrajete.',
    photoHint: 'Bez fotky.',
  },
  {
    popup: { ...TEXT, id: 'photo-full', variant: 'photo-full', image: PHOTO },
    label: 'Velká fotka — text přes spodní část fotky',
    value: 'photo-full',
    note: 'Celé okno je fotografie, text leží na tmavém přechodu dole. Nejvíc emocí — pro silnou fotku z utkání nebo ze šatny.',
    photoHint: 'Na výšku 4:5, aspoň 1080 × 1350 px, dole klidnější plocha.',
  },
  {
    popup: { ...TEXT, id: 'dark', variant: 'dark', image: PHOTO },
    label: 'Tmavé okno v klubových barvách',
    value: 'dark',
    note: 'Tmavý panel jako „Nejbližší zápas" s lime akcenty. Fotka je jen ztmavený pruh nahoře.',
    photoHint: 'Fotka volitelná, ukáže se jen pruh nahoře.',
  },
  {
    popup: { ...TEXT, id: 'dark-bare', variant: 'dark', image: null },
    label: 'Tmavé okno bez fotky',
    value: 'dark',
    note: 'Nejčistší varianta, když fotka není po ruce.',
    photoHint: 'Bez fotky.',
  },
  {
    popup: POSTER,
    label: 'Hotový plakát — celý obrázek i s textem',
    value: 'poster',
    note: 'Celé okno je jeden obrázek (např. z Canvy), který už nese text. Celý obrázek vede na vyplněnou adresu. Do pole „Co je na plakátu" se přepíše jeho text pro nevidomé.',
    photoHint: 'Povinný, na výšku 4:5 (1080 × 1350 px), nic se neořízne.',
  },
  {
    popup: { ...TEXT, id: 'split', variant: 'split', image: PHOTO },
    label: 'Fotka vedle textu',
    value: 'split',
    note: 'Na počítači fotka vlevo a text vpravo, na mobilu fotka nahoře a text pod ní.',
    photoHint:
      'Čtverec, aspoň 1200 × 1200 px, motiv uprostřed (ořízne se jinak na mobilu a jinak na počítači).',
    wide: true,
  },
]

export default function PopupVariantsPage() {
  return (
    <SubpageShell hatch={false} surface="paper">
      <header className="mx-auto max-w-page px-gutter pt-16 text-center">
        <Kicker>Interní náhled</Kicker>
        <PageTitle className="mx-auto mt-5 max-w-200" size="sm">
          Vyskakovací okna
        </PageTitle>
        <p className="mx-auto mt-4 max-w-160 leading-relaxed text-pretty text-dim">
          Vzhledy okna, které se jednou ukáže návštěvníkovi homepage. Vybírá se v adminu:{' '}
          <strong className="font-semibold">Obsah → Vyskakovací okna → Vzhled okna</strong>. Tady
          jsou statické ukázky, křížek ani tlačítka nic nezavírají.
        </p>
      </header>

      <div className="mx-auto grid max-w-page gap-x-8 gap-y-14 px-gutter pt-12 pb-20 md:pt-16 lg:grid-cols-2">
        {SAMPLES.map((sample) => (
          <section className={cn('min-w-0', sample.wide && 'lg:col-span-2')} key={sample.popup.id}>
            <Eyebrow tone="club-dark">{sample.value}</Eyebrow>
            <CardTitle as="h2" className="mt-1" size="sm">
              {sample.label}
            </CardTitle>
            <p className="mt-2 max-w-160 text-sm leading-copy text-pretty text-dim">
              {sample.note}
            </p>
            <p className="mt-1 text-sm font-medium text-ink-soft">{sample.photoHint}</p>

            {/* Podklad napodobuje zatemněnou homepage za oknem. */}
            <div className="mt-5 flex justify-center rounded-card bg-scrim/55 px-4 py-8 md:px-8 md:py-10">
              <div
                className={cn(
                  popupFrameClassName(sample.popup),
                  'w-full overflow-hidden shadow-overlay',
                )}
              >
                <PopupContent
                  headingAs="h3"
                  headingId={`popup-demo-${sample.popup.id}`}
                  popup={sample.popup}
                />
              </div>
            </div>
          </section>
        ))}
      </div>
    </SubpageShell>
  )
}

export const metadata: Metadata = {
  title: brandTitle('Vyskakovací okna — interní náhled'),
  description: 'Interní přehled vzhledů vyskakovacího okna homepage webu HC Čestice.',
  robots: { index: false, follow: false },
}
