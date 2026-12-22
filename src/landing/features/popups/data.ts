import 'server-only'

import { cachedQuery, getPayloadClient } from '@/landing/data/query'
import { CACHE_TAGS } from '@/landing/data/tags'
import { toPopupView, type PopupView } from '@/landing/features/popups/view/popup'
import { errorMessage } from '@/lib/errors'

/** Kolik zapnutých oken web načítá. Ukáže se jedno, víc jich správce mít nebude. */
const POPUPS_LIMIT = 10

/**
 * Zapnutá vyskakovací okna, od nejvyšší priority.
 *
 * Filtr `active` je tady výslovně, i když ho dělá `access.read` kolekce:
 * Local API s `overrideAccess: false` ho aplikuje taky, ale spoléhat na
 * jediné místo u dat, která se ukazují veřejnosti, je zbytečné riziko.
 *
 * Období (`startsAt` / `endsAt`) se tu **nefiltruje**. `new Date()` uvnitř
 * cache by zamrzlo na celou dobu entry; okna se vracejí i s daty a „je
 * aktuální" rozhoduje klient (`isPopupLive`, `pickPopup`). Homepage zůstává
 * statická.
 */
const fetchPopupsCached = cachedQuery(
  async (): Promise<PopupView[]> => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'popups',
      where: { active: { equals: true } },
      sort: '-priority',
      limit: POPUPS_LIMIT,
      depth: 1,
      select: {
        variant: true,
        startsAt: true,
        endsAt: true,
        image: true,
        imageAlt: true,
        eyebrow: true,
        heading: true,
        body: true,
        ctaLabel: true,
        ctaUrl: true,
        priority: true,
        version: true,
        delaySeconds: true,
      },
      populate: {
        // `url` se skládá z `filename` až v afterRead hooku — bez něj v `select`
        // by zůstal prázdný a `next/image` by spadl na chybějícím `src`.
        media: { url: true, filename: true, alt: true, width: true, height: true, updatedAt: true },
      },
      overrideAccess: false,
    })
    // Okno, které nemá co ukázat (plakát bez obrázku a bez nadpisu), se zahodí.
    return docs.map(toPopupView).filter((popup): popup is PopupView => popup !== null)
  },
  // v2: `PopupView` je unie podle `variant` (vzhled okna) a nese `imageAlt`.
  { key: 'popups', version: 'v2', tags: [CACHE_TAGS.popups], revalidate: 3600 },
)

/**
 * Okno je ozdoba homepage, ne její obsah: chyba čtení (chybějící tabulka před
 * migrací, výpadek databáze) vrací prázdný seznam a stránka se vyrenderuje
 * bez okna. Chyba se nezacachuje — výjimka z `unstable_cache` se neukládá,
 * takže další render zkusí dotaz znovu.
 */
export async function fetchPopups(): Promise<PopupView[]> {
  try {
    return await fetchPopupsCached()
  } catch (error) {
    console.error(`[popups] okna se nenačetla: ${errorMessage(error)}`)
    return []
  }
}
