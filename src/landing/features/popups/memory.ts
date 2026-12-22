import type { SeenPopups } from './view/popup'

/**
 * Co si prohlížeč pamatuje o zavřených oknech: jeden klíč v `localStorage`
 * s mapou `{ [id okna]: verze }`. Je to funkční úložiště (bez něj by se okno
 * ukazovalo při každé návštěvě), souhlas s cookies tedy nepotřebuje; patří
 * ale do přehledu na `/cookies`.
 */
export const POPUPS_STORAGE_KEY = 'hc-popups'

/**
 * Obsah klíče → mapa. Poškozený JSON nebo cizí tvar je prázdná mapa, ne
 * výjimka; nečíselné záznamy se zahazují.
 */
export function parseSeen(raw: string | null): SeenPopups {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {}
    const seen: SeenPopups = {}
    for (const [id, version] of Object.entries(parsed)) {
      if (typeof version === 'number' && Number.isFinite(version)) seen[id] = version
    }
    return seen
  } catch {
    return {}
  }
}

/**
 * Přečte zapamatovaná okna, nebo `null`, když úložiště není k dispozici
 * (zablokované cookies a úložiště, anonymní režim některých prohlížečů).
 * Volající pak okno **neukáže**: bez paměti by se ukazovalo při každé návštěvě.
 */
export function readSeen(): SeenPopups | null {
  try {
    return parseSeen(window.localStorage.getItem(POPUPS_STORAGE_KEY))
  } catch {
    return null
  }
}

/** Zapamatuje, že okno ve verzi `version` už návštěvník viděl. Chyby úložiště se ignorují. */
export function markSeen(id: string, version: number): void {
  try {
    const seen = parseSeen(window.localStorage.getItem(POPUPS_STORAGE_KEY))
    seen[id] = Math.max(seen[id] ?? 0, version)
    window.localStorage.setItem(POPUPS_STORAGE_KEY, JSON.stringify(seen))
  } catch {
    // Plné nebo zablokované úložiště: příště se okno ukáže znovu, nic horšího.
  }
}
