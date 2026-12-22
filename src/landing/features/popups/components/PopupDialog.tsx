'use client'

import { useEffect, useId, useRef } from 'react'

import { markSeen } from '@/landing/features/popups/memory'
import type { PopupView } from '@/landing/features/popups/view/popup'
import { cn } from '@/lib/utils'

import { PopupContent, popupFrameClassName, popupLabelProps } from './PopupContent'

/**
 * Samotné `<dialog>` s obsahem okna. Žije v líném chunku: `PopupModal` ho
 * načte (`dynamic`) teprve ve chvíli, kdy je jisté, že se okno ukáže —
 * návštěvník, který ho už viděl, nebo stránka bez zapnutého okna ho nestahuje.
 *
 * Nativní `<dialog>` + `showModal()` dává focus trap, zavření Esc, inert
 * pozadí i vrácení fokusu bez JavaScriptu navíc (Radix Dialog by do bundlu
 * přidal desítky kB).
 *
 * Okno se zapamatuje v okamžiku **zobrazení**, ne zavření: kdo odejde přes
 * tlačítko, nesmí ho při návratu dostat podruhé.
 */
export function PopupDialog({ popup, onClosed }: { popup: PopupView; onClosed: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    markSeen(popup.id, popup.version)
  }, [popup])

  const close = () => dialogRef.current?.close()

  return (
    <dialog
      {...popupLabelProps(popup, headingId)}
      className={cn(
        'm-auto overflow-y-auto overscroll-contain p-0 backdrop:bg-scrim/60',
        popupFrameClassName(popup),
      )}
      onClick={(event) => {
        // Klik na zatemnění: terčem je samotný `<dialog>`, obsah má vlastní obal.
        if (event.target === event.currentTarget) close()
      }}
      onClose={onClosed}
      ref={dialogRef}
    >
      <PopupContent headingId={headingId} onClose={close} popup={popup} />
    </dialog>
  )
}
