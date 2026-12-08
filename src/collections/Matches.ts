import type { CollectionConfig, Field } from 'payload'

import { authenticated } from '../access/authenticated'
import { notSyncedFromAhl } from '../access/notSyncedFromAhl'
import { matchDisplayTitle, matchDisplayTitleAfterRead } from '../hooks/matchDisplayTitle'
import { generateMatchSlug } from '../hooks/matchSlug'
import { revalidateLanding, revalidateLandingDelete } from '../hooks/revalidateLanding'
import { revalidateMatchFeeds, revalidateMatchFeedsDelete } from '../hooks/revalidateMatchFeeds'
import { CLUB_NAME } from '../lib/club'
import { VISIBLE_MATCH } from '../lib/matchVisibility'

/**
 * Dvojice polí NAŠE / SOUPEŘ vedle sebe: `<base>Ours` a `<base>Opp`. Názvy
 * i popisky jsou součást schématu (sloupce v DB, `payload-types`), takže se
 * tu nesmí měnit bez migrace.
 */
const pairRow = (base: string, label: string, kind: 'number' | 'text' = 'number'): Field => {
  const field = (name: string, text: string): Field =>
    kind === 'number'
      ? { name, type: 'number', label: text, min: 0 }
      : { name, type: 'text', label: text }
  return {
    type: 'row',
    fields: [
      field(`${base}Ours`, `${label} — ${CLUB_NAME}`),
      field(`${base}Opp`, `${label} — soupeř`),
    ],
  }
}

export const Matches: CollectionConfig = {
  slug: 'matches',
  labels: {
    singular: 'Zápas',
    plural: 'Zápasy',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    // Veřejnost (REST, GraphQL, sitemapy i `llms.txt` s `overrideAccess: false`)
    // nevidí skryté zápasy; přihlášený správce ano. Fetchery landingu čtou přes
    // Local API bez access, takže tam filtr přidávají samy (`VISIBLE_MATCH`).
    read: ({ req }) => (req.user ? true : VISIBLE_MATCH),
    update: authenticated,
  },
  admin: {
    group: 'Hokej',
    useAsTitle: 'displayTitle',
    description:
      'Zápasy s vyplněným „ID zápasu na AHL" spravuje automatická synchronizace z AHL.cz — jejich údaje jsou jen pro čtení. Smazáním ID se zápas odpojí natrvalo (synchronizace ho už nepáruje ani nezakládá znovu) a jde upravit ručně.',
    defaultColumns: ['displayTitle', 'date', 'status', 'season', 'team'],
  },
  defaultSort: '-date',
  fields: [
    {
      name: 'displayTitle',
      type: 'text',
      admin: {
        hidden: true,
      },
      hooks: {
        beforeChange: [matchDisplayTitle],
        // Jen zobrazení v adminu (picker relace, seznam) — uložená hodnota je bez data.
        afterRead: [matchDisplayTitleAfterRead],
      },
    },
    {
      // Adresa patří webu, ne AHL — proto bez `notSyncedFromAhl`.
      name: 'slug',
      type: 'text',
      label: 'Adresa (slug)',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'Adresa detailu zápasu: /zapasy/<slug>. Vygeneruje se jednou při založení (datum + soupeř) a při přeložení zápasu se záměrně nemění, aby odkazy zůstaly stabilní. Prázdné pole se při uložení doplní. POZOR: ruční změna adresy rozbije už sdílené odkazy — stará adresa pak vrací 404 (přesměrování se nezakládá).',
      },
      hooks: {
        // Duplikát zápasu nesmí zdědit adresu originálu (je `unique`).
        // `undefined` nestačí: Payload hodnotu přepíše, jen když hook vrátí
        // něco jiného než `undefined` (`beforeDuplicate/promise.js`), takže
        // by slug originálu zůstal a insert by spadl na unikátním indexu.
        // S `null` hook `generateMatchSlug` slug vygeneruje znovu (`-2`).
        beforeDuplicate: [() => null],
      },
    },
    {
      // Bez `notSyncedFromAhl`: skrývá synchronizace i správce.
      name: 'hiddenOnWeb',
      type: 'checkbox',
      label: 'Skrýt na webu',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'Zápas se nezobrazí ve výpisech, widgetech, tabulce formy ani v sitemapě a jeho adresa vrací 404. Záznam zůstává. Zápas, který zmizel z AHL.cz, skryje synchronizace sama a po jeho návratu ho zase zobrazí.',
      },
      hooks: {
        // Kopie skrytého zápasu je nový zápas, ne skrytý duplikát.
        beforeDuplicate: [() => false],
      },
    },
    {
      name: 'date',
      access: { update: notSyncedFromAhl },
      type: 'date',
      required: true,
      index: true,
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'season',
      type: 'relationship',
      relationTo: 'seasons',
      required: true,
      index: true,
    },
    {
      name: 'team',
      type: 'relationship',
      relationTo: 'teams',
      required: true,
      index: true,
    },
    {
      name: 'competition',
      access: { update: notSyncedFromAhl },
      type: 'text',
      admin: { description: 'OLLH, VČHL, přátelák, turnaj…' },
    },
    {
      name: 'opponent',
      access: { update: notSyncedFromAhl },
      type: 'relationship',
      relationTo: 'opponents',
      required: true,
    },
    {
      name: 'home',
      access: { update: notSyncedFromAhl },
      type: 'checkbox',
      defaultValue: true,
      label: 'Domácí zápas',
    },
    {
      name: 'venue',
      access: { update: notSyncedFromAhl },
      type: 'text',
      label: 'Místo konání',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'scoreOurs',
          access: { update: notSyncedFromAhl },
          type: 'number',
          label: 'Góly HC Čestice',
          min: 0,
        },
        {
          name: 'scoreOpp',
          access: { update: notSyncedFromAhl },
          type: 'number',
          label: 'Góly soupeře',
          min: 0,
        },
      ],
    },
    {
      name: 'status',
      access: { update: notSyncedFromAhl },
      type: 'select',
      required: true,
      defaultValue: 'scheduled',
      options: [
        { label: 'Naplánováno', value: 'scheduled' },
        { label: 'Odehráno', value: 'played' },
        { label: 'Zrušeno', value: 'canceled' },
      ],
      index: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'overtime',
          access: { update: notSyncedFromAhl },
          type: 'checkbox',
          label: 'Prodloužení',
          defaultValue: false,
        },
        {
          name: 'shootout',
          access: { update: notSyncedFromAhl },
          type: 'checkbox',
          label: 'Nájezdy',
          defaultValue: false,
        },
      ],
    },
    {
      name: 'thirds',
      access: { update: notSyncedFromAhl },
      type: 'array',
      label: 'Třetiny',
      maxRows: 5,
      admin: {
        description:
          'Skóre po třetinách (příp. prodloužení/nájezdy). Prázdné = na webu se rozpis třetin nezobrazí.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'ours', type: 'number', label: 'HC Čestice', min: 0, required: true },
            { name: 'opp', type: 'number', label: 'Soupeř', min: 0, required: true },
          ],
        },
      ],
    },
    {
      name: 'ahl',
      type: 'group',
      label: 'AHL.cz',
      admin: { position: 'sidebar' },
      fields: [
        {
          name: 'matchId',
          type: 'number',
          label: 'ID zápasu na AHL',
          unique: true,
          index: true,
          hooks: {
            // Duplikát zápasu z AHL by zdědil `unique` ID a insert by spadl
            // (ověřeno `payload.duplicate`). Kopie je ruční zápas bez vazby.
            beforeDuplicate: [() => null],
          },
          admin: {
            description:
              'Podle tohoto ID se zápas páruje s AHL.cz. Dokud je vyplněné, synchronizovaná pole (datum, soupeř, skóre, branky, sestavy…) přepisuje AHL. Smazáním ID zápas odpojíte natrvalo a můžete ho upravovat ručně — synchronizace ho už znovu nespáruje podle data a soupeře. Znovu připojit jde jen ručním vrácením ID.',
          },
        },
        { name: 'hasReport', type: 'checkbox', label: 'Zápis vložen', admin: { readOnly: true } },
        {
          // Rozlišuje skrytí od synchronizace (zápas zmizel z AHL) od ručního:
          // po návratu zápasu na AHL job odkryje jen to, co sám skryl.
          name: 'hiddenBySync',
          type: 'checkbox',
          label: 'Skryt synchronizací (zmizel z AHL)',
          admin: { readOnly: true },
        },
        {
          name: 'syncedAt',
          type: 'date',
          label: 'Naposledy synchronizováno',
          admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
        },
        {
          name: 'draftPostCreated',
          type: 'checkbox',
          label: 'Koncept reportáže vytvořen',
          admin: { readOnly: true },
        },
        {
          // Verze zpracování zápisu. Podle ní job pozná zápasy, které je potřeba
          // znovu stáhnout, když se ze zápisu začne brát nové pole (backfill).
          // `null` = verze 1.
          name: 'detailVersion',
          type: 'number',
          label: 'Verze zpracování zápisu',
          admin: { readOnly: true, hidden: true },
        },
      ],
    },
    {
      name: 'goals',
      type: 'array',
      label: 'Branky',
      labels: { singular: 'Branka', plural: 'Branky' },
      access: { update: notSyncedFromAhl },
      admin: { initCollapsed: true, description: 'Plní synchronizace ze zápisu o utkání.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'time', type: 'text', label: 'Čas (mm:ss)' },
            {
              name: 'side',
              type: 'select',
              label: 'Strana',
              options: [
                { label: 'HC Čestice', value: 'ours' },
                { label: 'Soupeř', value: 'opp' },
              ],
            },
            { name: 'strength', type: 'text', label: 'Početní stav (5/4)' },
            { name: 'scoreAfter', type: 'text', label: 'Skóre po gólu' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'scorer', type: 'relationship', relationTo: 'players', label: 'Střelec' },
            { name: 'scorerName', type: 'text', label: 'Střelec (jméno z AHL)' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'assist1', type: 'relationship', relationTo: 'players', label: '1. asistence' },
            { name: 'assist1Name', type: 'text', label: '1. asistence (jméno z AHL)' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'assist2', type: 'relationship', relationTo: 'players', label: '2. asistence' },
            { name: 'assist2Name', type: 'text', label: '2. asistence (jméno z AHL)' },
          ],
        },
      ],
    },
    {
      name: 'lineup',
      type: 'array',
      label: 'Sestava',
      labels: { singular: 'Hráč', plural: 'Sestava' },
      access: { update: notSyncedFromAhl },
      admin: { initCollapsed: true, description: 'Plní synchronizace ze zápisu o utkání.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'player', type: 'relationship', relationTo: 'players', label: 'Hráč' },
            { name: 'name', type: 'text', label: 'Jméno (z AHL)' },
            { name: 'number', type: 'number', label: 'Číslo' },
            { name: 'goalie', type: 'checkbox', label: 'Brankář', defaultValue: false },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'goals', type: 'number', label: 'Góly', min: 0 },
            { name: 'assists', type: 'number', label: 'Asistence', min: 0 },
            { name: 'pim', type: 'number', label: 'Trestné minuty', min: 0 },
          ],
        },
      ],
    },
    {
      name: 'penalties',
      type: 'array',
      label: 'Tresty',
      labels: { singular: 'Trest', plural: 'Tresty' },
      access: { update: notSyncedFromAhl },
      admin: {
        initCollapsed: true,
        description:
          'Tresty ze zápisu o utkání. Plní synchronizace; u trestů soupeře se hráč neukládá.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'time', type: 'text', label: 'Čas (mm:ss)' },
            {
              name: 'side',
              type: 'select',
              label: 'Strana',
              // Výchozí `ours`: tresty uložené před zavedením pole byly jen naše.
              defaultValue: 'ours',
              options: [
                { label: 'HC Čestice', value: 'ours' },
                { label: 'Soupeř', value: 'opp' },
              ],
            },
            { name: 'minutes', type: 'number', label: 'Minuty', min: 0 },
            { name: 'kind', type: 'text', label: 'Druh trestu' },
            { name: 'reason', type: 'text', label: 'Důvod' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'player', type: 'relationship', relationTo: 'players', label: 'Hráč' },
            { name: 'playerName', type: 'text', label: 'Hráč (jméno z AHL)' },
          ],
        },
      ],
    },
    {
      name: 'stats',
      type: 'group',
      label: 'Statistika zápasu',
      // Field access na pojmenované skupině platí pro celou skupinu: při
      // zamčení se příchozí hodnota zahodí a doplní z uloženého dokumentu
      // (payload/dist/fields/hooks/beforeValidate/promise.js, getFallbackValue).
      access: { update: notSyncedFromAhl },
      admin: { description: 'Ze zápisu o utkání na AHL.cz, pořadí HC Čestice : soupeř.' },
      fields: [
        pairRow('penalties', 'Vyloučení'),
        pairRow('majors', 'Vyšší tresty'),
        pairRow('ppGoals', 'Branky v přesilovce'),
        pairRow('ppTime', 'Čas v přesilovce', 'text'),
      ],
    },
    {
      name: 'report',
      type: 'relationship',
      relationTo: 'posts',
      label: 'Reportáž',
    },
    {
      name: 'gallery',
      type: 'relationship',
      relationTo: 'galleries',
      label: 'Fotogalerie',
    },
  ],
  hooks: {
    beforeChange: [generateMatchSlug],
    // /zapasy ani home blok Sezóna nemají ISR — bez revalidace by se nový
    // zápas neobjevil až do dalšího buildu. `revalidateMatchFeeds` k tomu
    // invaliduje `matches-sitemap.xml` (detaily `/zapasy/[slug]`).
    afterChange: [revalidateLanding, revalidateMatchFeeds],
    afterDelete: [revalidateLandingDelete, revalidateMatchFeedsDelete],
  },
}
