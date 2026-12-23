import type {
  Access,
  CollectionConfig,
  Condition,
  DateFieldValidation,
  TextFieldSingleValidation,
  UploadFieldSingleValidation,
} from 'payload'
import { text, upload } from 'payload/shared'

import { authenticated } from '../access/authenticated'
import { revalidatePopups, revalidatePopupsDelete } from '../hooks/revalidatePopups'
import { getServerSideURL } from '../lib/getURL'
import { linkUrlValidator } from '../lib/linkUrl'

/**
 * Veřejnost (REST, GraphQL) vidí jen zapnutá okna, přihlášený správce
 * i rozepsaná. Local API ve fetcheru access nepoužívá, proto tam filtr
 * `active` stojí výslovně (viz `landing/features/popups/data.ts`).
 */
const readActiveOrAuthenticated: Access = ({ req: { user } }) =>
  user ? true : { active: { equals: true } }

/**
 * Konec musí být po začátku. `validate` pole bere začátek ze `siblingData`
 * (formulář) — update jen s `endsAt` ho nenese, pak se neověřuje.
 */
const endsAfterStart: DateFieldValidation = (value, { siblingData }) => {
  if (!value) return true
  const start = (siblingData as { startsAt?: string | null }).startsAt
  if (!start) return true
  if (new Date(value).getTime() <= new Date(start).getTime()) {
    return 'Konec zobrazování musí být později než začátek.'
  }
  return true
}

type PopupSiblings = { variant?: string | null; ctaLabel?: string | null }

const isPoster = (siblingData: unknown): boolean =>
  (siblingData as PopupSiblings).variant === 'poster'

/** Pole, která u hotového plakátu nedávají smysl (text nese obrázek). */
const unlessPoster: Condition = (_data, siblingData) => !isPoster(siblingData)
const onlyPoster: Condition = (_data, siblingData) => isPoster(siblingData)

/**
 * Nadpis je povinný u všech vzhledů kromě plakátu, proto ne `required: true`.
 *
 * Proč ne „povinný vždy a u plakátu jen skrytý": Payload pole skryté přes
 * `admin.condition` nevaliduje (`skipValidationFromHere` v
 * `fields/hooks/beforeChange/promise.js`), ale `required` by v databázi
 * vytvořilo `NOT NULL` — uložení plakátu s prázdným skrytým nadpisem by
 * spadlo až na insertu. Vyplňovat u plakátu nadpis jen pro čtečku by zase
 * znamenalo psát totéž dvakrát (význam obrázku nese `imageAlt`) a interní
 * `title` na web nepatří. Sloupec je proto nullable a povinnost hlídá tahle
 * validace; okno bez nadpisu, které by nemělo co ukázat, mapování zahodí
 * (`toPopupView`). Výchozí validátor `text` zůstává kvůli `maxLength`.
 */
const headingValidate: TextFieldSingleValidation = (value, options) =>
  text(value, { ...options, required: !isPoster(options.siblingData) })

/** Plakát bez obrázku nemá co ukázat; ostatním vzhledům stačí text. */
const imageValidate: UploadFieldSingleValidation = (value, options) =>
  upload(value, { ...options, required: isPoster(options.siblingData) })

/** Obrázek plakátu nese význam (text, datum…), takže bez popisu neprojde. */
const imageAltValidate: TextFieldSingleValidation = (value, options) =>
  text(value, { ...options, required: isPoster(options.siblingData) })

/**
 * Adresa tlačítka je povinná, jen když je vyplněný jeho text. U plakátu je
 * odkazem celý obrázek a text tlačítka je skrytý, takže adresa je volitelná.
 */
const ctaUrlValidate: TextFieldSingleValidation = (value, { siblingData }) =>
  linkUrlValidator({
    required: !isPoster(siblingData) && Boolean((siblingData as PopupSiblings).ctaLabel?.trim()),
  })(value)

/**
 * Vyskakovací okno na homepage (vánoční přání, turnaj, nová sezóna…).
 *
 * Jeden dokument = jedno okno. Ukáže se vždy jen jedno: mezi zapnutými
 * a aktuálními vyhrává vyšší `priority`. O tom, jestli je okno „aktuální"
 * (`startsAt` / `endsAt`) a jestli ho návštěvník už viděl, rozhoduje až
 * klient — homepage je statická a „teď" se do cache zapéct nesmí.
 */
export const Popups: CollectionConfig = {
  slug: 'popups',
  labels: {
    singular: 'Vyskakovací okno',
    plural: 'Vyskakovací okna',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: readActiveOrAuthenticated,
    update: authenticated,
  },
  admin: {
    group: 'Obsah',
    useAsTitle: 'title',
    description:
      'Okno, které se jednou ukáže návštěvníkovi homepage. Ukáže se jen zapnuté a v nastaveném období; zavřené okno se už stejnému návštěvníkovi neukáže.',
    defaultColumns: ['title', 'variant', 'active', 'startsAt', 'endsAt'],
    // Okno se kreslí vedle formuláře za běhu: stránka dostává rozepsaná data
    // přes `postMessage` a nepotřebuje koncepty ani uložení.
    livePreview: {
      url: ({ data }) => `${getServerSideURL()}/vzory/nahled-okna?id=${data?.id ?? ''}`,
    },
  },
  defaultSort: '-createdAt',
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Interní název',
      required: true,
      admin: { description: 'Jen pro orientaci v adminu, na webu se nezobrazí.' },
    },
    {
      name: 'variant',
      type: 'select',
      label: 'Vzhled okna',
      required: true,
      defaultValue: 'card',
      options: [
        { label: 'Karta — fotka nahoře, text pod ní', value: 'card' },
        { label: 'Velká fotka — text přes spodní část fotky', value: 'photo-full' },
        { label: 'Fotka vedle textu', value: 'split' },
        { label: 'Tmavé okno v klubových barvách', value: 'dark' },
        { label: 'Hotový plakát — celý obrázek i s textem (např. z Canvy)', value: 'poster' },
      ],
      admin: {
        description:
          'Všechny vzhledy vedle sebe ukazuje stránka /vzory/vyskakovaci-okna. „Velká fotka" a „Fotka vedle textu" bez nahrané fotky se ukážou jako Karta.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startsAt',
          type: 'date',
          label: 'Ukazovat od',
          admin: {
            date: { pickerAppearance: 'dayAndTime' },
            description: 'Volitelné. Prázdné = od zapnutí.',
          },
        },
        {
          name: 'endsAt',
          type: 'date',
          label: 'Ukazovat do',
          validate: endsAfterStart,
          admin: {
            date: { pickerAppearance: 'dayAndTime' },
            description: 'Volitelné. Prázdné = do vypnutí.',
          },
        },
      ],
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Fotografie / plakát',
      validate: imageValidate,
      admin: {
        description:
          'Karta: fotka na šířku 3:2. Velká fotka: na výšku 4:5, aspoň 1080 × 1350 px, dole klidnější plocha pro text. Fotka vedle textu: čtverec, aspoň 1200 × 1200 px, motiv uprostřed. Tmavé okno: volitelná, ukáže se jen jako ztmavený pruh nahoře. Plakát (povinný): celý obrázek i s textem, nejlépe na výšku 4:5 (1080 × 1350 px, v Canvě „Instagram příspěvek na výšku"); nic se neořízne. Kromě plakátu je fotka jen ozdobná a nemá v sobě mít text.',
      },
    },
    {
      name: 'imageAlt',
      type: 'text',
      label: 'Co je na plakátu (pro nevidomé)',
      maxLength: 300,
      validate: imageAltValidate,
      admin: {
        condition: onlyPoster,
        description:
          'Povinné. Přepište sem hlavní text z plakátu, např. „Vánoční turnaj HC Čestice, 27. 12. od 10:00 na zimním stadionu, vstup zdarma". Čtečka obrazovky ho přečte místo obrázku.',
      },
    },
    {
      name: 'eyebrow',
      type: 'text',
      label: 'Drobný nadpis',
      maxLength: 40,
      admin: {
        condition: unlessPoster,
        description: 'Malý popisek nad nadpisem, např. „Vánoce 2026".',
      },
    },
    {
      name: 'heading',
      type: 'text',
      label: 'Nadpis',
      maxLength: 80,
      validate: headingValidate,
      admin: { condition: unlessPoster, description: 'Povinné.' },
    },
    {
      name: 'body',
      type: 'textarea',
      label: 'Text',
      maxLength: 400,
      admin: {
        condition: unlessPoster,
        description: 'Volitelné. Pár vět, odstavce se oddělují prázdným řádkem.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'ctaLabel',
          type: 'text',
          label: 'Text tlačítka',
          maxLength: 30,
          admin: {
            condition: unlessPoster,
            description: 'Volitelné. Bez textu se tlačítko nezobrazí.',
          },
        },
        {
          name: 'ctaUrl',
          type: 'text',
          label: 'Adresa tlačítka / odkaz plakátu',
          validate: ctaUrlValidate,
          admin: {
            description:
              'Např. /zapasy nebo https://… Povinná, když je vyplněný text tlačítka. U plakátu volitelná: vyplněná udělá z celého obrázku odkaz.',
          },
        },
      ],
    },
    {
      name: 'active',
      type: 'checkbox',
      label: 'Zapnuto',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Vypnuté okno se na webu neukáže, i kdyby bylo v nastaveném období.',
      },
    },
    {
      name: 'priority',
      type: 'number',
      label: 'Priorita',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        step: 1,
        description: 'Když je aktuálních víc oken, ukáže se jen to s vyšším číslem.',
      },
    },
    {
      name: 'version',
      type: 'number',
      label: 'Verze',
      defaultValue: 1,
      min: 1,
      required: true,
      admin: {
        position: 'sidebar',
        step: 1,
        description:
          'Zvýšením čísla se okno ukáže znovu i těm, kdo ho už zavřeli. Oprava překlepu verzi měnit nemusí.',
      },
    },
    {
      name: 'delaySeconds',
      type: 'number',
      label: 'Zpoždění (s)',
      defaultValue: 2,
      min: 1,
      max: 30,
      required: true,
      admin: {
        position: 'sidebar',
        step: 1,
        description: 'Za kolik sekund po otevření stránky se okno ukáže.',
      },
    },
  ],
  hooks: {
    afterChange: [revalidatePopups],
    afterDelete: [revalidatePopupsDelete],
  },
}
