'use client'

import { useLivePreview } from '@payloadcms/live-preview-react'
import React, { useId } from 'react'

import { toPopupView, type PopupDoc } from '@/landing/features/popups/view/popup'
import { getClientSideURL } from '@/lib/getURL'
import { cn } from '@/lib/utils'

import { PopupContent, popupFrameClassName } from './PopupContent'

/**
 * Náhled okna v adminu (**Vyskakovací okna → Živý náhled**). Stránka běží
 * v iframe vedle formuláře a Payload jí posílá rozepsaná data přes
 * `postMessage` (`useLivePreview`), takže se okno mění s psaním, ještě před
 * uložením. Šířka iframe je šířka okna prohlížeče, přepínač Mobile / Tablet /
 * Desktop v adminu tedy ukáže i responzivní chování.
 *
 * Kreslí tytéž komponenty jako web (`toPopupView` → `PopupContent`), včetně
 * náhrad za chybějící fotku (velká fotka bez fotky je karta), takže správce
 * vidí to, co uvidí návštěvník. Bez `<dialog>`, paměti a zpoždění: okno je
 * hned vidět a nic se tu nezavírá.
 *
 * Odkaz tlačítka v náhledu nikam nevede (`pointer-events-none`), ať správce
 * kliknutím neodnavigoval iframe pryč z náhledu.
 */
export function PopupLivePreview({ popupId }: { popupId: number | null }) {
  const headingId = useId()
  const { data } = useLivePreview<Partial<PopupDoc>>({
    // `id` potřebuje `useLivePreview`: podle něj volá `/api/popups/<id>`, kde server
    // doplní nenahraná data a načte obrázek. Bez něj je to 404 a náhled zůstane prázdný.
    initialData: popupId ? { id: popupId } : {},
    serverURL: getClientSideURL(),
    depth: 1,
  })

  // Nový, ještě neuložený dokument nemá `id`, verzi ani zpoždění; mapování je potřebuje.
  const popup = toPopupView({
    ...data,
    id: data.id ?? 0,
    variant: data.variant ?? 'card',
    version: data.version ?? 1,
    delaySeconds: data.delaySeconds ?? 2,
  })

  return (
    <div className="fixed inset-0 z-1000 flex overflow-y-auto bg-scrim/60 p-4">
      {/* Cookie lišta by se v iframe objevila přes náhled. */}
      <style>{'#cc-main{display:none!important}'}</style>
      <div
        className={cn(
          'pointer-events-none relative m-auto overflow-hidden',
          popup ? popupFrameClassName(popup) : 'w-11/12 max-w-md rounded-section bg-surface p-6',
        )}
      >
        {popup ? (
          <PopupContent headingId={headingId} popup={popup} />
        ) : (
          <p className="text-center text-sm text-ink-soft">
            Vyplňte nadpis (u plakátu obrázek a popis), ať je co ukázat.
          </p>
        )}
      </div>
    </div>
  )
}
