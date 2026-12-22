'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'

import { readSeen } from '@/landing/features/popups/memory'
import { pickPopup, type PopupView } from '@/landing/features/popups/view/popup'

/**
 * `vanilla-cookieconsent` přidá tuhle třídu na `<html>`, dokud je vidět
 * úvodní lišta (`document.documentElement`, ověřeno v balíčku 3.1.0).
 */
const CONSENT_VISIBLE_CLASS = 'show--consent'

/** Pauza mezi vyřízením cookie lišty a ukázáním okna, ať se nepřekryjí. */
const AFTER_CONSENT_MS = 600

/**
 * Dialog s obsahem je v samostatném chunku. `loadDialog` ho stahuje ručně
 * (rozehřátí cache modulu), `dynamic` ho pak jen vykreslí — okno se kvůli
 * stahování neopozdí a chunk se vůbec nestahuje, když se nemá co ukázat.
 */
const loadDialog = () => import('./PopupDialog').then((module) => module.PopupDialog)
const PopupDialog = dynamic(loadDialog, { ssr: false })

/**
 * Vyskakovací okno homepage (vánoční přání, turnaj…). Dostane všechna zapnutá
 * okna a na klientu vybere jedno: aktuální, ještě neviděné, s nejvyšší prioritou.
 *
 * Rozhoduje se až v `useEffect`, protože homepage je statická a „teď" ani
 * „co už návštěvník viděl" se do HTML zapéct nedá. Server proto kreslí
 * `null`, takže není co nesedět při hydrataci.
 *
 * Do hlavního balíčku stránky patří jen tohle rozhodování (pár set bajtů nad
 * `pickPopup` a `readSeen`). Vzhledy, `<dialog>` a ikony jsou v `PopupDialog`
 * a stahují se až po uplynutí zpoždění — a jen tomu, komu se okno ukáže.
 * Bez zapnutého okna stránka tuhle komponentu nevykreslí vůbec (viz `page.tsx`).
 *
 * Tahle komponenta je jen chování (výběr, cookie lišta, paměť). Vzhled kreslí
 * `PopupContent` podle `variant`, bez vazby na `<dialog>`, takže ho umí ukázat
 * i statický katalog `/vzory/vyskakovaci-okna`.
 */
export function PopupModal({ popups }: { popups: readonly PopupView[] }) {
  const [popup, setPopup] = useState<PopupView | null>(null)

  useEffect(() => {
    const seen = readSeen()
    // Bez úložiště se nezapamatuje, že okno bylo vidět → radši neukázat vůbec.
    if (!seen) return
    const chosen = pickPopup(popups, Date.now(), seen)
    if (!chosen) return

    let timer: ReturnType<typeof setTimeout> | undefined
    const reveal = () => setPopup(chosen)
    const afterConsent = () => {
      timer = setTimeout(reveal, AFTER_CONSENT_MS)
    }

    timer = setTimeout(() => {
      // Chunk se stahuje až po zpoždění, ne při načtení stránky: do té doby
      // se s hydratací a obrázky hlavního obsahu nepere o šířku pásma.
      void loadDialog()
      // Nový návštěvník má dole cookie lištu; okno počká, až ji vyřídí.
      if (document.documentElement.classList.contains(CONSENT_VISIBLE_CLASS)) {
        window.addEventListener('cc:onFirstConsent', afterConsent, { once: true })
      } else {
        reveal()
      }
    }, chosen.delayMs)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('cc:onFirstConsent', afterConsent)
    }
  }, [popups])

  if (!popup) return null

  return <PopupDialog onClosed={() => setPopup(null)} popup={popup} />
}
