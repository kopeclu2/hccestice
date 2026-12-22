/**
 * Založí do kolekce `popups` vánoční okno 2026 s návrhem textů.
 *
 * Texty jsou návrh ke schválení, proto se okno zakládá **vypnuté**
 * (`active: false`): správce v adminu doplní fotku, text upraví a zapne ho.
 * Uložení v adminu spustí revalidační hook, takže se web obnoví sám a tenhle
 * skript žádnou revalidaci nepotřebuje. `--active` zapne okno rovnou (lokální
 * zkouška); `--image <id>` přiřadí fotku z Médií.
 *
 * Idempotentní: okno se stejným interním názvem se přeskočí, nic se nepřepisuje.
 * Výchozí je **nanečisto**, zápis `--apply`. Zápis jde s `disableRevalidate`
 * (mimo Next runtime `revalidateTag` padá).
 *
 * Spuštění:
 *   bun --env-file=.env scripts/seed/seed-popup.ts
 *   NODE_ENV=production bun --env-file=.env scripts/seed/seed-popup.ts --apply
 *
 * Proti produkci jen s `NODE_ENV=production`, jinak Payload push čeká na y/N.
 */
import { getPayload } from 'payload'

import { pragueLocalToUtc } from '@/lib/datetime'
import config from '@/payload.config'

const args = process.argv.slice(2)
const apply = args.includes('--apply')
const active = args.includes('--active')
const imageIndex = args.indexOf('--image')
const imageId = imageIndex >= 0 ? Number(args[imageIndex + 1]) : null

if (imageIndex >= 0 && !Number.isInteger(imageId)) {
  console.error('Použití: seed-popup.ts [--apply] [--active] [--image <id média>]')
  process.exit(1)
}

const TITLE = 'Vánoce 2026'

const payload = await getPayload({ config })

const existing = await payload.find({
  collection: 'popups',
  where: { title: { equals: TITLE } },
  limit: 1,
  depth: 0,
  pagination: false,
  select: {},
})

if (existing.docs.length) {
  console.log(`= okno „${TITLE}" už existuje (id ${existing.docs[0].id}), nic se nemění`)
  process.exit(0)
}

const data = {
  title: TITLE,
  variant: 'card' as const,
  active,
  startsAt: pragueLocalToUtc('2026-12-20T00:00').toISOString(),
  endsAt: pragueLocalToUtc('2027-01-06T23:59').toISOString(),
  eyebrow: 'Vánoce 2026',
  heading: 'Veselé Vánoce a šťastný nový rok!',
  body: 'Děkujeme, že nám fandíte v hale i na dálku. Přejeme klidné svátky a v novém roce se těšíme na viděnou na ledě.\n\nHC Čestice',
  ctaLabel: 'Rozpis zápasů',
  ctaUrl: '/zapasy',
  version: 1,
  delaySeconds: 2,
  ...(imageId ? { image: imageId } : {}),
}

console.log(`${apply ? '+' : '·'} okno „${TITLE}" (${active ? 'zapnuté' : 'vypnuté'})`)
console.log(`  období: ${data.startsAt} – ${data.endsAt}`)
console.log(`  nadpis: ${data.heading}`)

if (!apply) {
  console.log('\nNanečisto, nic se nezapsalo. Zápis: --apply')
  process.exit(0)
}

const created = await payload.create({
  collection: 'popups',
  data,
  context: { disableRevalidate: true },
})
console.log(`\nHotovo: založeno okno id ${created.id}.`)
process.exit(0)
