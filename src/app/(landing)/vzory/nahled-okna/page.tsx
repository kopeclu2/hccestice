import type { Metadata } from 'next'
import React from 'react'

import { PopupLivePreview } from '@/landing/features/popups/components/PopupLivePreview'
import { brandTitle } from '@/lib/brandTitle'

/**
 * Živý náhled vyskakovacího okna pro admin (`admin.livePreview` kolekce
 * `popups`). Stránka sama žádná data nemá: rozepsaný dokument jí posílá
 * formulář v adminu přes `postMessage`, takže z ní nic neuniká a nemusí být
 * za přihlášením. Mimo vyhledávače (`noindex`).
 */
export const metadata: Metadata = {
  title: brandTitle('Náhled vyskakovacího okna'),
  robots: { index: false, follow: false },
}

export default async function PopupPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>
}) {
  // Admin přidává `?id=` k adrese náhledu (viz `admin.livePreview` v `Popups.ts`).
  const raw = (await searchParams).id
  const id = Number(Array.isArray(raw) ? raw[0] : raw)

  return <PopupLivePreview popupId={Number.isInteger(id) && id > 0 ? id : null} />
}
