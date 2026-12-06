import Link from 'next/link'
import React from 'react'

import { Button } from '@/components/ui/button'
import { LEAGUE_RESULTS_URL } from '@/landing/content'
import { Eyebrow, Highlight } from '@/landing/ui/Kicker'
import { PageHeader } from '@/landing/ui/PageHeader'

import type { SeasonPill } from './SeasonFilters'
import { SeasonSelect } from './SeasonSelect'

/**
 * Hlavička stránky zápasů: drobečky, titulek s lime zvýrazněním, perex,
 * watermark „VČHL", výběr sezóny (rozbalovací nabídka, stav v URL) a odkaz
 * na výsledky VČHL na ahl.cz.
 */
export function MatchesHeader({
  seasons,
  activeSlug,
}: {
  seasons: SeasonPill[]
  activeSlug: string | null
}) {
  return (
    <PageHeader
      /* Nad následujícími sekcemi (`SectionShell` je `z-1`), aby je rozbalená
         nabídka sezón překryla, ne aby pod nimi zmizela. */
      className="z-10"
      filters={
        <>
          {seasons.length > 0 && <Eyebrow className="mr-1.5">Sezóna</Eyebrow>}
          <SeasonSelect activeSlug={activeSlug} basePath="/zapasy" seasons={seasons} />
        </>
      }
      /* Výrazné CTA na výsledky VČHL vpravo od výběru sezóny, na mobilu na
         vlastním řádku. `metaClassName` prázdné: výchozí obal je ztišený
         text skrytý pod `md`, tlačítko si styl nese samo. */
      meta={
        <Button asChild size="lg" variant="dark" withArrow>
          <Link href={LEAGUE_RESULTS_URL} rel="noreferrer" target="_blank">
            Výsledky VČHL online
          </Link>
        </Button>
      }
      metaClassName=""
      perex="Rozlosování, výsledky a průběžná tabulka Východočeské hokejové ligy. Domácí zápasy hrajeme na zimním stadionu v Rychnově nad Kněžnou."
      title={
        <>
          Zápasy <Highlight>a tabulka</Highlight>
        </>
      }
      trail={[{ label: 'Zápasy' }]}
      watermark="VČHL"
    />
  )
}
