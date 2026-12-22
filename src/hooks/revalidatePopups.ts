import { createRevalidateHooks, type RevalidationPlan } from '@/hooks/createRevalidateHooks'
import { CACHE_TAGS } from '@/landing/data/tags'

/**
 * Změna vyskakovacího okna → okamžitě expiruje seznam oken (`popups-list`),
 * který čte homepage. Profil `{ expire: 0 }`, ne `'max'`: redakční obsah,
 * vypnuté okno nesmí první návštěvník po uložení ještě vidět.
 *
 * Bez `revalidatePath`: tag se propaguje i do prerenderované homepage.
 * Seed a importy posílají `context.disableRevalidate` (řeší továrna).
 */
export const POPUPS_REVALIDATION: Omit<RevalidationPlan, 'paths'> = {
  label: 'vyskakovací okna',
  tags: [CACHE_TAGS.popups],
  profile: { expire: 0 },
}

const hooks = createRevalidateHooks(POPUPS_REVALIDATION)

export const revalidatePopups = hooks.afterChange
export const revalidatePopupsDelete = hooks.afterDelete
