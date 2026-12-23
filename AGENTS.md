<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Struktura `src/landing/`

| složka | co v ní je |
|---|---|
| `ui/` | design systém: tlačítka, nadpisy, karty, dekorace — bez znalosti domény |
| `layout/` | kostra stránek: `SubpageShell`, navigace, patička, údržba |
| `blocks/` | CMS bloky (`Component.tsx` + `config.ts`) a `render.tsx`; blok neimportuje jiný blok |
| `features/<doména>/` | `matches`, `posts`, `galleries`, `roster`, `history`, `contact`, `sponsors`, `trainings`, `products`, `navigation`, `pages` (fetcher dokumentu `pages` a JSON-LD home stránky) |
| `data/` | průřezové fetchery (`site`, `maintenance`, `session`, `landingSlugs`) a infrastruktura datové vrstvy: `query` (`cachedQuery`, `getPayloadClient`), `tags` (`CACHE_TAGS`) |
| `lib/` | pomocníky nad Payload dokumenty: `media`, `payload`, a `listUrl` (`buildListUrl`). Obecné helpery (`routes`, `datetime`, `plural`, `fold`, `teamName`, `club`, `errors`) jsou v `src/lib/` |
| `types.ts` | sdílené jádro view-modelů (`Photo`, `PersonCard`, `SiteLinks`, obsah hero a patičky) |

Uvnitř feature: `components/` (prezentace), `data` (fetchery, `server-only`),
`view/` (čisté mapování bez I/O — smí do klienta), `types.ts`. Menší features
mají `data.ts` a `types.ts` přímo v kořeni. Typy jedné domény žijí v její
`types.ts`, ne v `landing/types.ts`. Prezentační komponenta, kterou potřebuje
víc bloků (`MatchesWidgetView`, `StandingsCard`, `RosterWidgetView`,
`ProductTile`, `Countdown`), patří do `components/` feature, ne do bloku.
`features/*/components` jsou anglicky; složky v `src/app/` zůstávají česky (URL).

`landing/lib/listUrl.ts` — `buildListUrl(base, { filters, page, pageKey, hash })`
skládá adresu výpisu: filtry jdou před stránkou, prázdný filtr v adrese není
a první strana do URL nepatří. Výpis `/zapasy` předává `pageKey: 'strana'`,
ostatní výpisy mají výchozí `page`. Parametr je v indexu vyhledávačů,
takže se nepřejmenovává.

`landing/data/query.ts` — `cachedQuery(fn, { key, version, tags, revalidate })`
je jediná cesta k tagované datové cache (`unstable_cache` pod React `cache()`,
`revalidate` výchozí 3600 s) a `getPayloadClient()` jediné místo, které volá
`getPayload`. Klíč a `version` se nemění, dokud se nemění tvar dat; tag je
povinný (viz „Cache a renderovací režimy").

# Konvence kódu

## Kam co patří

| místo | co v něm je |
|---|---|
| `src/lib/` | izomorfní moduly: bez `server-only`, bez importu Payload configu. Smí je importovat klient, admin, hooky, seed skripty i vitest (`routes`, `club`, `teamName`, `fold`, `datetime`, `plural`, `errors`, `jsonLd`, `matchSlug`, `slugifyCs`, `indexNow`, `rateLimit`) |
| `src/server/` | serverové utility nad Payloadem (`getDocument`, `getRedirects`), všechny s `import 'server-only'` |
| `src/landing/ui`, `layout`, `blocks`, `features`, `data`, `lib` | viz „Struktura `src/landing/`" |
| `src/hooks/` | hooky kolekcí a globalů; revalidační stavíte přes `createRevalidateHooks` |
| `src/collections`, `globals`, `fields`, `plugins`, `jobs`, `ahl`, `email`, `endpoints` | Payload config a serverová logika mimo frontend |
| `scripts/seed/` | jednorázové skripty spouštěné ručně přes `bun`; patří do nich `context: { disableRevalidate: true }` |

## `server-only`

Mají ho moduly, které sahají na Payload nebo `next/headers` a patří jen na
server: fetchery v `landing/**/data`, `landing/data/*` a `src/server/*`.
Import z klientské komponenty pak shodí build srozumitelnou chybou místo
tichého tažení Payload configu do klientského bundlu.

Nemají ho moduly dosažitelné z `payload.config.ts`, ze seed skriptů a z testů
(např. `lib/indexNow.ts`, `lib/rateLimit.ts`, hooky, `plugins/*`): mimo Next
runtime `server-only` při importu hodí výjimku, takže by spadl `payload
migrate`, `generate:types`, seed skripty a `api.int.spec.ts`. Stejně tak
nemají `server-only` čisté moduly v `view/` a `navHref.ts`, které importují
klientské komponenty. Ve vitestu je balíček nahrazený stubem
(`tests/stubs/server-only.ts`, alias ve `vitest.config.mts`), aby šly
v unit testech importovat i fetchery.

## Sdílené moduly — použij místo vlastní kopie

| modul | použij místo |
|---|---|
| `lib/routes` (`routes`, `linkOrNull`, `collectionDocPath`) | skládání `` `/zapasy/${slug}` `` a podobných cest |
| `landing/lib/listUrl` (`buildListUrl`) | ruční `URLSearchParams` pro filtry a stránkování výpisů |
| `lib/club` (`CLUB_NAME`, `SITE_NAME`, `CLUB_LOGO`, `CLUB_PREFIXES`) | literály „HC Čestice", cesta k logu a seznamy předpon |
| `lib/teamName` (`monogram`, `teamCode`, `initials`, `stripClubPrefix`) | vlastní zkratky, iniciály a odstraňování „HC"/„SK" z názvů |
| `lib/fold` | `normalize('NFD').replace(…)` pro porovnávání a slugy |
| `lib/datetime` | zakládání `Intl.DateTimeFormat`; datumy jsou v Europe/Prague |
| `lib/plural` | ruční skloňování počtů |
| `lib/errors` (`errorMessage`) | `e instanceof Error ? e.message : String(e)` v `catch` |
| `landing/data/query` (`cachedQuery`) + `landing/data/tags` (`CACHE_TAGS`) | holé `unstable_cache` a tag zapsaný jako řetězec |
| `hooks/createRevalidateHooks` (`createRevalidateHooks`, `applyRevalidation`) | ručně psané `afterChange` / `afterDelete` s `revalidateTag` |

## UI primitiva (shadcn)

Jeden systém místo dvou paralelních: `src/components/ui/*` (shadcn, Radix +
cva, napojené na značku přes proměnné v `globals.css`).

- **Tlačítka a CTA pilulky** jsou `Button` z `components/ui/button`:
  `<Button variant size withArrow>` pro tlačítko, `<Button asChild><Link …/></Button>`
  pro odkaz (`Slottable` vloží šipku `withArrow` dovnitř `<a>`), `buttonVariants()`
  pro holé třídy a `ButtonArrow` pro pilulku, která není button ani odkaz.
  `pill.ts`, `PillButton` a `PillLink` už neexistují, hlídá to `no-pill-import`
  v `check-tokens`. `key` v `map()` patří na `<Button asChild>`, ne na `<Link>`.
- **Mobilní menu** je `Sheet`, **drobečky** `Breadcrumb`. `Sheet` nesmí přijít
  o overlay ani když je panel přes celou obrazovku: Radix v něm drží zámek
  scrollu (`RemoveScroll`), proto `overlayClassName="bg-transparent"`.
- **FAQ** shadcn nepoužívá: `blocks/Faq/Accordion.tsx` je Server Component
  s nativním `<details name>` bez řádku klientského JS (`ui/accordion.tsx`
  neexistuje, `@radix-ui/react-accordion` je z `package.json` pryč). Společné
  `name` (unikátní na blok, `useId`) dělá z položek výlučnou skupinu (Chrome 120, Safari 17.2, Firefox 130;
  starší prohlížeč nechá otevřít víc otázek najednou, nic se nerozbije), ikona
  +/− se přepíná CSS (`group-open:`). Radix navíc uměl šipky a Home/End mezi
  otázkami; to je ve WAI-ARIA vzoru volitelné a za ~7 kB gzip na každé stránce
  s FAQ se nevyplatilo.
- **Mobilní menu je líné.** Burger v `landing/layout/NavMobile.tsx` je
  v hlavním bundlu a nese ARIA, kterou by jinak dodal Radix trigger
  (`aria-expanded`, `aria-haspopup`, `aria-controls`). `NavMobilePanel.tsx`
  (Sheet, focus trap, `react-remove-scroll`) je `dynamic()` chunk a ten se
  dostane do bundlu jen přes `import()`:
  - `dynamic()` musí být volané uvnitř klientského modulu (`'use client'`);
    ze Server Componenty by hranici chunku nevytvořilo.
  - Přednačtení při `onPointerEnter` a `onFocus` na burgeru; oba spouštěče
    sdílí `loadPanel`, takže se `import()` dedupuje. Na dotyku najetí není,
    proto klik **nejdřív počká na chunk** (`aria-busy` na burgeru,
    `aria-expanded` zůstává `false`) a teprve pak menu otevře.
  - Selhání importu (po deployi chunk starého buildu už neexistuje) řeší
    `window.location.reload()`, ne error boundary stránky; offline se jen
    zruší stav „načítá se".
  - Panel se montuje při prvním otevření a pak zůstane (zavírací animace).
  - Fokus po zavření se vrací **výslovně** (`onCloseAutoFocus` →
    `triggerRef.current?.focus()`). Radix by ho vrátil na prvek, který měl
    fokus při montáži panelu, a ten se kvůli línému chunku může od kliknutí
    na burger lišit; burger je jediný vlastník otevření.
- **JS stránky, naměřený na produkčním buildu** (first load, gzip, kB):

  | stránka | před fází 4c | po 4c (Accordion + Sheet v bundlu) | po optimalizaci |
  |---|---|---|---|
  | `/` | 312 | 330 | 311 |
  | detail článku | 307 | 320 | 307 |
  | `/soupiska` | 304 | 319 | 306 |
  | `/kontaky` | 312 | 330 | 311 |

  Accordion a Sheet v hlavním bundlu přidaly 13–18 kB na každou stránku,
  proto se nový klientský primitiv z shadcn nejdřív měří (`next build`,
  First Load JS). `/kontaky` je **CMS stránka** renderovaná přes `[slug]`
  (`.next/server/app/kontaky.html`); `/kontakt` je jiná, ručně psaná route
  a tahle řada se na ní neměřila.
- **Sentry v prohlížeči je líný** (`lib/sentryClient.ts`). `instrumentation-client.ts`
  je v hlavním balíčku každé stránky, proto Sentry SDK (~42 kB gzip) **nesmí
  importovat staticky** — jen `import type`. SDK se načte po události `load`
  v nečinnosti prohlížeče (nejpozději za 5 s); do té doby `bufferEarlyErrors`
  ukládá `error` a `unhandledrejection` (max. 10) a po načtení je odešle.
  Error boundaries volají `captureClientError`, ne `Sentry.captureException`
  (statický import v `error.tsx` by SDK vrátil do balíčku stránky). Cena:
  přechod routerem před načtením SDK se nezaznamená a pageload transakce
  nezachytí úplný začátek. Naměřeno lokálně: initial JS home 312 → 260 kB
  gzip, mobilní LCP 3,9 → 3,5 s, TBT 22 → 60 ms (inicializace SDK padne do
  okna měření).
- **Cizí iframe (mapa, YouTube, tabulky) jen po kliknutí.** Nový `<iframe>`
  na cizí host se nepíše přímo: `landing/ui/ClickToLoadEmbed` vykreslí
  zástupný rámeček a iframe vloží až po kliknutí (do té doby se třetí strana
  nekontaktuje, neodchází jí IP; volba je jen ve stavu stránky, bez cookies).
  Legacy HTML (`legacyHtml`, `RawHtml`) jde přes `landing/lib/legacyEmbeds`
  (`renderLegacyHtml`), který po sanitizaci nahradí iframy zástupnými
  rámečky, a `EmbedLoader` (jeden posluchač na dokumentu, nevykresluje nic)
  je po kliknutí vymění zpět (`lib/embedActivate`). Adresu normalizuje
  `normalizeEmbedUrl` v `lib/embedHosts`: `https`, `youtube-nocookie.com`,
  jen hosty ze seznamu. Hotlinkované obrázky z cizích domén to neřeší.
  Naměřeno: First Load JS +0…+2 kB gzip.
- **Formuláře** se skládají z `Field` / `FieldLabel` / `FieldError` a
  `Controller` z react-hook-form (doporučený vzor shadcn, komponenta `form` se
  dál nevyvíjí). Vzor je `ContactField` v `ContactForm.tsx`; `ui/field.tsx` je
  bez `FieldSeparator`. Šablonový blok `landing/blocks/Form/**` zůstal na
  `register` + vlastních `Error` a `Width` (formBlock nemá v DB žádnou stránku).
- `shadcn add` generuje starší vzhled s `React.forwardRef`, hardcoded barvami a
  uvozovkami; po vygenerování kód přepsat podle okolních souborů (tokeny,
  prettier, `function`) a Radix balíčky držet na jedné verzi, jinak se do
  bundlu dostanou dvě kopie `react-primitive` a `react-slot`.

## Pojmenování a styl

- Složky v `src/app/` jsou česky (tvoří URL); identifikátory, komponenty
  a soubory v `src/` anglicky.
- Named exporty. `export default` jen tam, kde ho vyžaduje Next
  (`page`, `layout`, `route`, `error`, `not-found`, `loading`) nebo Payload;
  výjimkou zůstává `components/RichText` (obě varianty) a `lib/canUseDOM`.
- Komponenty jsou deklarace `function`; nový kód nepoužívá `React.FC`.
  `const X: React.FC` zůstává (~55 výskytů) v kódu zděděném ze šablony
  Payloadu a v kódu, který ho přebírá jako typ: `components/admin` a
  `VchlSync` (admin komponenty), `components/ui`, `components/Media`,
  `AdminBar`, `LivePreviewListener`, `PayloadRedirects`, `landing/blocks/Form/*`
  a pár bloků (`Banner`, `Code`, `MediaBlock`, `RawHtml`, `Trainings`,
  `YouTube`, `RenderBlocks`). Při úpravě takového souboru se převádí jen
  tehdy, když tím nevznikne zbytečně velký diff.
- Žádné `any`. `eslint-disable` a `@ts-expect-error` jen s důvodem
  v komentáři (dnes `plugins/index.ts`, `plugins/auditor.ts`, `blocks/Form`
  a React hooky v klientských komponentech). Kde se typy nedají srovnat,
  cast má jednořádkový komentář proč.
- Pořadí importů hlídá ESLint (`import/order`, abecedně, `@/` jako interní).

## Nástroje

- `bun run format` (Prettier, vč. řazení Tailwind tříd), `format:check` v CI.
- Husky `pre-commit`: `lint-staged` (Prettier + ESLint na staged souborech)
  a `scripts/check-tokens.mjs` (hlídač design tokenů).
- CI (`.github/workflows/deploy.yml`): `format:check`, `lint`, `check`
  (`check:tokens` + `check:types`) a `test:unit`. `test:unit` vynechává
  `api.int.spec.ts`, který potřebuje Postgres; ten běží jen v `test:int`.
- Unit testy jsou v `tests/int/*.int.spec.ts` (vitest). Nesahají na síť ani
  databázi: `next/cache` a balíčky e-mailových adapterů se mockují
  (`email-adapter`, `internal-revalidate`), kolekce pluginů se skládají ručně
  (`navigation-overrides`).

# Navigace landing page

Navigaci spravuje správce v adminu: **Nastavení → Menu** (kontejner `hlavni`)
a **Nastavení → Položky menu**. Pořadí odkazů se přetahuje myší v poli
„Položky menu" na kontejneru.

## Model

`NavItem` (`src/landing/features/navigation/types.ts`) rozpojuje tři role, které dřív plnil
jediný string `href`:

| pole | role |
|---|---|
| `label` | text odkazu |
| `anchor` | `id` sekce na homepage (bez `#`); prázdné = sekce na home není |
| `path` | cesta na podstránku; prázdné = položka žije jen jako kotva |

Cíl odkazu skládá `navHref(item, 'home' \| 'subpage')`
(`src/landing/features/navigation/navHref.ts`). Tím zmizely konstanty `SUBPAGE_HREF`
a `PAGE_ONLY_LINKS` — druhá je derivovatelná z `anchor === null`.

`navHref.ts` je oddělený od `data.ts` **záměrně**: `data.ts`
sahá na `getPayload`, takže kdyby si klientské komponenty (`SiteNav`,
`NavMobile`) tahaly resolvery odtud, přišel by do klientského bundlu
server-only Payload config a build spadne.

## Adaptérová vrstva nad pluginem

Kolekce `navigation-containers` a `navigation-items` přidává
`payload-cms-navigation-plugin`. Plugin je nezralý — anglické labely, žádné
hooky, pole navíc (`parent`, `children`, `order`, `className`,
`localeVisibility`) a validace, která nepočítá s naším modelem.

Srovnává ho `src/plugins/navigationOverrides.ts`, registrovaný **hned za
ním** v `src/plugins/index.ts`. Pravidla, když se ho budete dotýkat:

- Pluginy se skládají sekvenčně a řadí podle `plugin.order ?? 0`
  (`payload/dist/config/build.js`). Plugin `order` nemá, takže o pořadí
  rozhoduje pozice v poli `plugins`.
- Adaptér **hodí výjimku**, když kolekce nenajde. Bez toho by se změna API
  pluginu projevila jen anglickým adminem a nikdo by nepoznal proč.
- Polím se hodnoty **mutují**, ne kopírují spreadem — `Field` je
  diskriminovaná unie a `{ ...field }` ji rozšíří tak, že přestane být
  přiřaditelná zpět.
- Pluginu **nikdy nepředávat** `localization` option: doplnil by
  `config.localization` a přepsal schéma všech kolekcí projektu
  (každé `localized` pole → `_locales` tabulka). V push mode masivní
  destruktivní migrace.
- Položky se zakládají jako typ „Cesta nebo kotva" (v pluginu `external`).
  Varianta `internal` vyžaduje povinnou relaci na kolekci `pages`, ale
  `/zapasy`, `/soupiska`, `/fotogalerie`, `/aktuality`, `/historie-klubu`
  a `/sponzori` jsou ručně psané Next stránky, ne dokumenty v CMS.

## Cache a revalidace

Navigace je na každé stránce, takže se cachuje **tagem**, ne časem
(`unstable_cache` s tagem `navigation` v `src/landing/features/navigation/data.ts`).
Tag se propaguje i na build-time prerenderované stránky, takže jedno
`revalidateTag('navigation', 'max')` pokryje i `/aktuality/[slug]`.

`unstable_cache` bez `options.revalidate` má TTL **jeden rok** — hook
`src/hooks/revalidateNavigation.ts` proto není vylepšení, ale podmínka
funkčnosti. Musí být na `afterChange` i `afterDelete` **obou** kolekcí.

Seed a importní skripty musí posílat `context: { disableRevalidate: true }`.
Bez toho `revalidateTag` mimo Next runtime spadne na
`Invariant: static generation store missing`.

# Auditní log

Kdo v adminu co změnil, řeší `payload-auditor` nakonfigurovaný v
`src/plugins/auditor.ts`. V adminu **Systém → Auditní log**.

## Co plugin sám neumí

Balíček ukládá jen `operation`, `hook`, `scope`, `userAgent` a `identifier`
— a `identifier` je **slug kolekce**, ne ID dokumentu. Uživatele neloguje
vůbec. Použitelný záznam proto skládá `describeCollection` /
`describeGlobal`, které dopisují `documentId` a `user`; k tomu musí existovat
stejnojmenná pole na kolekci (`configureRootCollection`), jinak je Payload
při `create` zahodí.

Další odchylky od dokumentace balíčku, ověřené v jeho `dist/`:

- `attachGlobalConfig` posílá u globalů natvrdo `scope: 'collection'` —
  přepisuje se v `describeGlobal`.
- Root kolekce má v balíčku slug `Audit-log` (velké A); nahrazujeme vlastní
  konfigurací se slugem `audit-log`.
- Kolekce nemá `access`, takže by přihlášený správce mohl logy mazat.
  Je proto zamčená na read-only; plugin i úklidová úloha zapisují Local API
  (`overrideAccess` tam defaultuje na `true`), takže je to nebrzdí.

## Rozsah a retence

Sledují se `afterChange` a `afterDelete` na kolekcích projektu i na těch od
pluginů (`redirects`, `forms`, `navigation-*`), u `users` navíc `afterLogin`
a `afterLogout`. Globaly `afterChange`.

**Čtení se neloguje záměrně** — frontend prerenderuje ~380 stránek a
`afterRead` by log zavalil. Vynechané jsou i `form-submissions` (plní je
veřejný formulář) a `search` (zrcadlo článků, přepisuje ho searchPlugin).

Retence je 90 dní. Maže ji úloha `cleanup-payload-auditor-log`, kterou
plugin registruje a v `onInit` si dopíše `jobs.autoRun` s frontou
`payload-auditor-queue`. Funguje to jen proto, že Payload volá
`_initializeCrons()` až **za** `onInit` (`payload/dist/index.js:452` vs
`:463`). Cron běží uvnitř Node procesu — při škálování na víc instancí by
se úklid spouštěl vícekrát.
Pozor: cron se po redeployi nespustí sám, dokud někdo neotevře admin — řeší to
až `src/instrumentation.ts`, viz „Synchronizace VČHL → Past s crony".

Buffer je nastavený na `realtime` místo výchozího `time`: výchozí strategie
drží logy v RAM (ztráta při redeployi) a její `setInterval` v dev režimu
přežívá HMR.

`auditor()` musí být **poslední** v poli `plugins` — hooky věší jen na
kolekce, které v configu už existují.

## Migrace

Kvůli auditní tabulce má repo poprvé migrace (`src/migrations/`), protože
v produkci (`NODE_ENV=production`) je `push` vypnutý
(`@payloadcms/db-postgres/dist/connect.js:110`).

- `…_baseline` je snímek schématu **před** pluginem. V produkci se nesmí
  spouštět (tabulky už existují) — jednorázově se označí za splněnou:
  `INSERT INTO payload_migrations (name, batch, created_at, updated_at)
  VALUES ('<název baseline>', 1, now(), now());`
- `…_add_audit_log` vytvoří `audit_log` a rozšíří enumy fronty úloh. Tahle
  se v produkci reálně spustí (`bun run migrate`).
- Lokální vývoj migrace nepoužívá, jede dál na `push`.

# SEO

Čtyři vrstvy, které se **nepřekrývají** — každá vlastní jinou část:

| vrstva | co vlastní |
|---|---|
| `@payloadcms/plugin-seo` | pole `meta` (title, description, image) na `pages` a `posts` |
| `src/lib/generateMeta.ts` | `generateMetadata` na stránkách frontendu |
| `src/app/(landing)/(sitemaps)/*` + `next-sitemap` | `/sitemap.xml` (index), `pages-`, `posts-`, `gallery-` a `matches-sitemap.xml`, `/robots.txt` |
| `src/app/llms.txt/route.ts` | `/llms.txt` |

Náhled adresy v poli SEO v adminu (`generateURL` pluginu) skládá
`src/lib/seoPreviewUrl.ts` přes `lib/routes`, podle kolekce, kterou plugin
předává jako `collectionSlug` (`posts` → `/aktuality/{slug}`, `pages` →
`/{slug}`, `home` → `/`). Dřív to bylo `/{slug}` pro všechno, takže náhled
článku vedl na neexistující adresu.

## llms.txt

`src/app/llms.txt/route.ts`, ne `payload-plugin-llms-txt` — ten neumí
flattenovat blokové layouty do Markdownu a `pages` jsou blokové. Ze stejného
důvodu tady **není** `llms-full.txt`.

Cachuje se tagem `llms-txt`, ne časem, stejně jako sitemapy vedle.
`unstable_cache` bez `options.revalidate` má TTL jeden rok, takže
`revalidateTag('llms-txt', 'max')` v `revalidatePage` / `revalidatePost` není
optimalizace, ale podmínka funkčnosti.

Ručně psané Next stránky (`/zapasy`, `/soupiska`, …) nejsou dokumenty v CMS,
takže je žádný dotaz na kolekce nevrátí — jsou vyjmenované ručně v sekci
„Sekce webu" (`lib/llmsTxt.ts`).

Text skládá čistá funkce `buildLlmsTxt` v `src/lib/llmsTxt.ts` (testovaná, bez
I/O), route jen načte data. Začíná shrnutím klubu (fakta z `lib/club.ts`,
kontakt ze `siteConfig`), pak sekce webu, nejbližší zápasy (5), poslední
výsledky (5), další stránky, 30 článků **s popisem** a 10 nejnovějších alb.
Vyřazuje cesty z kolekce `redirects` (stejný filtr jako sitemapy) a zápasy
bez času výkopu. Zápasy mění tag `matches-list` a „od teď" počítá
`scheduleFrom()` mimo cache a vstupuje do klíče argumentem; pojistné
`revalidate` je proto 3600 s, ne 86400 s.

# Cache a renderovací režimy

Projekt **nemá** zapnuté `cacheComponents`, takže platí předchozí model
(`node_modules/next/dist/docs/01-app/02-guides/caching-without-cache-components.md`)
a datová cache se dělá `unstable_cache`, ne `use cache`.

| režim | routy |
|---|---|
| statické + ISR 600 s | `/`, `/[slug]`, `/historie-klubu`, `/soupiska`, `/sponzori` |
| SSG + ISR 600 s | `/aktuality/[slug]`, `/fotogalerie/[slug]`, `/produkty/[slug]`, `/zapasy/[slug]` |
| **plně dynamické** | `/aktuality`, `/fotogalerie`, `/zapasy` |
| dynamické on-demand | `/clanky/*`, `/fotoalbum/*`, route handlery (vč. `/internal/revalidate`, viz Synchronizace VČHL) |

Ty tři dynamické jsou dynamické kvůli `searchParams` (filtry a stránkování
v URL), ne omylem. Důsledek, na kterém se to láme: **`revalidatePath` na ně
nefunguje** — nemají cache entry routy. Jediná funkční invalidace je tag,
proto `src/landing/data/tags.ts`.

## Tři pravidla, bez kterých se to rozejde

1. **Tag i `revalidate`, ne jen tag.** `unstable_cache` bez
   `options.revalidate` má TTL **jeden rok**. `export const revalidate = 600`
   na stránce ho **neobnoví** — regenerace si vezme tutéž entry. „ISR
   pojistka" v komentářích u rout tedy platí jen pro fetchery obalené React
   `cache()`. Všechny tagované cache proto mají `revalidate` jako záchrannou
   síť pro případ, že hook neproběhne (seed s `disableRevalidate`, výjimka
   při zápisu).
2. **`revalidateTag(tag, 'max')` je stale-while-revalidate.** První
   návštěvník po uložení dostane ještě starou verzi. U redakčního obsahu
   (`posts-list`, `navigation`, `site-config`, `galleries-list`,
   `matches-list`) se proto používá `{ expire: 0 }`; `'max'` zůstává jen
   u crawlerských feedů (sitemapy, `llms-txt`). `updateTag()` expiruje taky
   okamžitě, ale jde volat jen ze Server Action — admin ukládá přes REST,
   kde vyhodí `E872`.
3. **`new Date()` nesmí být uvnitř cachované funkce.** Zamrzne v ní na celou
   dobu její životnosti. `matches.ts` proto počítá hranici „od teď"
   v `scheduleFrom()` **mimo** cache a předává ji argumentem, takže vstupuje
   do klíče a každou hodinu vzniká nová entry.

## `loading.tsx` nesmí být nad routou, která redirectuje

Byl na `(landing)/`, tedy nad celým webem. Suspense boundary z něj nastartuje
streaming, a jakmile streaming začne, `permanentRedirect` nemá kam poslat
hlavičku — Next ho degraduje na klientský `<meta http-equiv="refresh">`
s HTTP **200**.

Tím přestaly být HTTP redirecty **všechny** legacy přesměrování
z eStránkového importu: `/clanky/*`, `/fotoalbum/*` i přejmenované slugy
(`PayloadRedirects` na `/[slug]`, `/aktuality/[slug]`, `/fotogalerie/[slug]`).
Ověřeno na produkčním buildu: `/clanky/historie-klubu.html` vracelo 200
s meta tagem, po odebrání `loading.tsx` 308 na `/historie-klubu`. Přesun
redirectu do `generateMetadata` to **neřeší** — boundary je i nad ní
(taky ověřeno).

Fallback proto žije jen v `zapasy/(vypis)/loading.tsx`. Výpis `/zapasy` je
jediná dynamická routa, jejíž potomek (`/zapasy/[slug]`, detail zápasu) žádný
redirect nepotřebuje — ale `notFound()` na něm by při Suspense boundary
nad ním taky vracelo 200. Proto je výpis v route group `(vypis)`: `loading.tsx`
platí jen pro něj a detail ho nad sebou nemá (viz „Detail zápasu").
`/aktuality` a `/fotogalerie` ho nedostaly, protože jejich `[slug]` děti
redirecty servírují.

Redirecty se dělají `permanentRedirect()` (308), ne `redirect()` — ten posílá
**307 Temporary** (`docs/…/functions/redirect.md`, „Why does `redirect` use
307 and 308?"), takže crawler starou URL z indexu nevyřadí. Statická pravidla
v `redirects.ts` mají `permanent: true` odjakživa; runtime cesta se s nimi
rozcházela.

## Média

Payload servíruje soubory přes `/api/media/file/:filename` a **žádnou cache
hlavičku nenastavuje** — ověřeno v
`node_modules/payload/dist/uploads/endpoints/getFile.js`. Doplňuje ji
`upload.modifyResponseHeaders` na kolekci `media`
(`max-age=31536000, immutable`).

`immutable` je bezpečné jen díky verzi v URL: `getMediaUrl(url, updatedAt)`.
Proto `Photo` nese `updatedAt` a **každé** volání `getMediaUrl` v repu druhý
argument předává. Nový odkaz bez něj znamená, že se výměna souboru pod
stejným názvem návštěvníkům rok neprojeví.

`images.minimumCacheTTL` je 31 dní. Default Next 16 je 4 hodiny (v 15 minuta),
takže sharp na 3,7GB boxu bez swapu překódovával všechny varianty čtyřikrát
denně. Invalidovat optimalizovanou variantu jinak než změnou URL nejde —
mechanismus na to Next nemá.

## Co zbývá (není v repu)

- **Volume na `/app/.next/cache`.** Není podmínka funkčnosti — adresář si
  kontejner vyrobí sám (Dockerfile ho zakládá a chownuje na `nextjs`).
  Přežití mezi deployi má cenu jen kvůli `.next/cache/images`: klíč je hash
  z `[CACHE_VERSION, href, width, quality, mimeType]` **bez build ID**
  (`server/image-optimizer.js:675`), takže se entries dají zdědit a sharp
  nemusí po každém deployi překódovat všechno znovu na boxu bez swapu.
  `fetch-cache` (`unstable_cache`) za volume nestojí — studený start je
  jeden dotaz na klíč (33 ms proti 8 ms). Prerenderované HTML tu **není**,
  to píše `FileSystemCache` do `.next/server/app`
  (`file-system-cache.js:320-324`) a nese ho standalone.
- **`max-age` pro HTML.** Next posílá u ISR jen `s-maxage`
  (`server/lib/cache-control.js`), takže prerenderované stránky necachuje
  prohlížeč ani Traefik a každé načtení jde na origin. Nejlevnější velký skok,
  ale chce cache na reverzní proxy nebo CDN.
- **`cacheComponents` + `use cache`.** Jediná cesta, jak tu dynamickou trojici
  dostat na statický shell s dynamickou dírkou. Znamená přepis celé datové
  vrstvy (`revalidateTag` → `cacheTag`/`cacheLife`), takže vlastní větev
  a vlastní měření.

# Ochrana formulářů (Cloudflare Turnstile)

Od 27. 11. 2026 místo reCAPTCHA v3 (Google). Důvody: Turnstile nepoužívá
cookies ani úložiště v prohlížeči (zásady cookies nepotřebují řádek
`_GRECAPTCHA`), nemá skóre, které by odmítalo legitimní návštěvníky, a doména
už je u Cloudflare. reCAPTCHA navíc v produkci nebyla nastavená vůbec
(`RECAPTCHA_SECRET` chyběl, takže kontaktní formulář každé odeslání odmítal).

Klíče: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (GitHub Variable, zapéká se do
buildu) a `TURNSTILE_SECRET_KEY` (runtime env v Coolify, **ne** do repa ani
do Variables). Bez nich se ověření **mimo produkci přeskakuje** (dev a CI
nepotřebují účet u Cloudflaru), v produkci se odeslání odmítne. Site key a
secret jsou z jednoho widgetu v Cloudflare → Turnstile (režim Managed,
domény `hccestice.cz`, `www.hccestice.cz`, `localhost`).

Dva odesílací kanály, dvě různé ochrany — a **nikdy obě na jeden požadavek**,
protože token je jednorázový a druhé ověření Cloudflare odmítne:

| kanál | ochrana |
|---|---|
| `landing/blocks/Form` → `POST /api/form-submissions` (REST) | hook `hooks/verifyTurnstile` (`beforeOperation` na `form-submissions`, přes `formSubmissionOverrides.hooks`), token v hlavičce `x-turnstile-token` |
| `landing/features/contact` → server action, local API | `verifyTurnstileToken()` v `action.ts` |

Hook hlídá jen `payloadAPI === 'REST'` a přihlášené (`req.user`) pouští —
admin panel jde taky přes REST, takže bez toho by správce nemohl s odeslanými
formuláři pracovat.

Klient: `lib/turnstile/useTurnstile` vrací `{ containerRef, getToken, reset }`.
Skript se vkládá **líně z formuláře** (ne z layoutu), widget je
`appearance: 'interaction-only'`, tedy neviditelný, dokud návštěvníka
nepotřebuje vyzvat. `getToken()` čeká na vyřešenou výzvu nejvýš 10 s; bez site
key vrací `null` a požadavek jde bez hlavičky — rozhodnutí zůstává na
serveru. Po každém odeslání se volá `reset()`, protože token je jednorázový.

Pravidla, když se toho budete dotýkat:

- `lib/turnstile/verify.ts` je **bez `server-only`** záměrně: importuje ho
  hook dosažitelný z `payload.config.ts`, a ten by mimo Next runtime shodil
  `payload migrate` a seed skripty (viz „`server-only`"). Secret se čte jen
  tady a nikdy se neimportuje z klientské komponenty.
- Ověření je **fail closed**: výpadek nebo chyba siteverify odeslání odmítne
  (timeout 5 s). Cloudflare ale nevypadává často a spam ze zablokovaného
  formuláře je menší škoda než otevřená brána.
- CSP (`next.config.ts`, zatím report-only): `challenges.cloudflare.com`
  v `script-src`, `frame-src` a `connect-src`.
- Nemá `payload-recaptcha-v3` ani ambientní deklarace; balíček z
  `package.json` zmizel.

# E-maily

Do 21. 8. 2026 neměl projekt `email` v configu vůbec, takže form-builder
notifikace **nikam neodcházely** a reset hesla do adminu nefungoval. Odchozí
poštu teď řeší `src/email/`.

## Volba adapteru

`src/email/adapter.ts` vybírá podle env proměnných, od nejsilnější
konfigurace k nejslabší:

| podmínka | adapter |
|---|---|
| `RESEND_API_KEY` | `@payloadcms/email-resend` |
| `SMTP_HOST` | `@payloadcms/email-nodemailer` |
| nic z toho | vlastní `logAdapter` — mail se jen vypíše do logu |

Fallback je **vlastní záměrně**: `nodemailerAdapter()` bez argumentů si
zakládá účet na ethereal.email, což je síťový request při bootu a
`InvalidConfiguration` (spadlý start celé appky) kdykoli běžíme offline —
viz `createMockAccount` v `@payloadcms/email-nodemailer/dist/index.js`.
V produkci loguje fallback `error`, v devu `warn`.

`EMAIL_OVERRIDE_RECIPIENT` přepošle **všechny** maily na jednu adresu; obě
oficiální adaptery to umí nativně (`overrideRecipientAddress`).

`EMAIL_FROM_ADDRESS` u Resendu musí být na doméně ověřené přes SPF + DKIM —
klubová adresa na `seznam.cz` tam neprojde. U SMTP naopak typicky **musí**
odpovídat účtu, kterým se autentizujeme.

## Šablony

Layout skládá `src/email/render.ts`: tabulkové HTML s inline styly, protože
Outlook neumí flex ani grid, Gmail zahazuje `<style>` v přeposlaných zprávách
a žádný klient neresolvuje CSS custom properties. Barvy proto jdou z hex
zrcadla `LANDING_COLORS` (`src/landing/tokens.ts`) — včetně `surface`
a `on-contrast`, takže v `render.ts` není holé `#fff`. Nový mirror záměrně
nevznikl, `theme-hex-parity` v `scripts/check-tokens.mjs` hlídá jen jednu
cestu a druhý soubor by z dohledu vypadl.

Každá šablona vrací `html` **i** `text`. Textová varianta není volitelná —
bez ní roste spamové skóre. Výjimka je reset hesla: Payload u
`forgotPassword` umí jen `generateEmailHTML`.

| šablona | registrace |
|---|---|
| `templates/formSubmission.ts` | `beforeEmail` v `formBuilderPlugin` |
| `templates/resetPassword.ts` | `auth.forgotPassword` na kolekci `users` |

`RESET_TOKEN_HOURS` je zdroj pravdy pro `forgotPassword.expiration` i pro
text v mailu — nechat je rozejít znamená lhát uživateli o platnosti odkazu.

## Co dorovnává `wrapFormEmails`

Plugin form-builder posílá dál i **prázdné hlavičky**. `from: ''` je přitom
past: Resend si default dosadí (`mapFromAddress`), ale nodemailer dělá
`{ from: default, ...message }`, takže prázdná hodnota default **přepíše** a
SMTP mail bez odesílatele odmítne. Hook proto `from`, `to` i `replyTo`
dorovnává z `src/email/config.ts`.

Dva druhy mailu se rozlišují podle adresáta — když `to` obsahuje hodnotu pole
`email` z odeslaných dat, je to autoresponder (bez tabulky odpovědí a bez
odkazu do adminu), jinak notifikace klubu.

`beforeEmail` se volá z **afterChange** hooku
(`plugin-form-builder/dist/collections/FormSubmissions/hooks/sendEmail.js`),
takže `doc.id` na parametrech reálně je, i když je typ deklaruje jako
`BeforeChangeParams`. Bez toho by v notifikaci nebyl odkaz do administrace.

## Kontaktní formulář

Adresáty i texty drží dokument `forms` v databázi, zakládá je
`scripts/seed/seed-contact-form.ts` (notifikace klubu + potvrzení odesílateli).
Seed umí i **doplnit e-maily existujícímu formuláři** — starší verze je
neuměla, takže formulář v produkci je bez nich a je nutné seed spustit znovu.

Pole „E-mail od" zůstává v seedu prázdné záměrně: odesílatele dorovná
`wrapFormEmails` z `EMAIL_FROM_ADDRESS`, takže změna adresy je otázka env
proměnné a ne editace dokumentu v databázi.

# Systémové stránky

Handoff `design_maintance/HC Cestice Systemove Stranky.dc.html` — 404, 500,
údržba a prázdné stavy.

| stránka | soubor |
|---|---|
| 404 | `src/app/(landing)/not-found.tsx` |
| 500 | `src/app/(landing)/error.tsx` |
| chyba v root layoutu | `src/app/global-error.tsx` |
| údržba | brána v `src/proxy.ts` (HTTP 503) + stránka `/udrzba` |

Společné díly: `landing/ui/ErrorCode.tsx` (obří obrysový kód + `ErrorMeta`),
`landing/ui/PuckTrail.tsx`, utility `text-stroke-none`, `hatch-lime` a
animace `--animate-puck-trail(-fast)` v `globals.css`.

## 500 nesmí stát na `SubpageShell`

Error boundary **musí** být Client Component, takže do ní nesmí `async`
`SubpageShell` (tahá Payload). Je to zároveň jediná správná volba: kdyby si
chybová stránka načítala navigaci a patičku z databáze, spadla by na téže
chybě, která ji vyvolala. Handoff to potvrzuje — jeho 500 má nahoře jen logo.

Next 16 předává error boundary **`retry`**, ne `reset`
(`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md`).
`reset` pořád existuje, ale jen překreslí boundary bez nového fetche, takže
u serverové chyby by tlačítko „Obnovit stránku" nic neudělalo.

`global-error.tsx` nahrazuje root layout, takže k němu nedoteče `globals.css`
ani `next/font`. Barvy proto jdou inline z `LANDING_COLORS` (text na plochách
je `on-contrast`, ne `#fff`) a `metadata`
export tam nefunguje (titulek se dává Reactovým `<title>`). Kompozici 500
záměrně nekopíruje — bez tokenů by z ní byl duplikát, který se rozejde
při první změně designu.

## Režim údržby

Přepínač je v adminu: **Nastavení webu → Režim údržby** (`siteConfig.maintenance`).

Brána žije v **`src/proxy.ts`** (v Next 16 nástupce `middleware`), ne
v root layoutu. Proxy běží před každou routou, takže funguje stejně pro
prerenderované, ISR i dynamické stránky a vrací korektní **HTTP 503**
s `Retry-After: 600`, `X-Robots-Tag: noindex` a `Cache-Control: no-store`.

**Proč ne layout** (16. 10. 2026, výpadek produkce): brána byla v root
layoutu a přihlášení ověřovala přes `headers()` jen při zapnutém režimu.
Prerenderované stránky (home, detaily zápasů, galerií, článků) se ale
regenerují přes ISR, a jakmile regenerace se zapnutým režimem sáhla na
`headers()`, Next stránku shodil na „Page changed from static to dynamic
at runtime" → návštěvník dostal **HTTP 500**, ne údržbovou stránku.
Layout proto `headers()` nesmí volat vůbec.

| díl | role |
|---|---|
| `src/lib/maintenanceGate.ts` | čistá logika: které cesty brána zavírá (`isGatedPath`), rozhodnutí `pass` / `bypass` / `block`, názvy cookies |
| `src/proxy.ts` | čte stav, ověří správce, vrací 503 s HTML údržbové stránky |
| `src/app/internal/maintenance/route.ts` | stav pro proxy z tagované cache; s `?session=1` ověří přihlášení přes `payload.auth` |
| `src/app/(landing)/udrzba/page.tsx` | údržbová stránka — náhled pro správce i zdroj HTML, které proxy vrací |
| `landing/layout/MaintenanceNotice.tsx` | lišta „Režim údržby je zapnutý" pro správce (klientská, podle cookie) |

- **Stav** proxy čte z `/internal/maintenance` (volá se na
  `127.0.0.1:$PORT`, standalone poslouchá jen IPv4) a drží ho 5 s v paměti
  procesu. Route čte `fetchMaintenance()` — tagovanou cache, kterou
  `hooks/revalidateMaintenance.ts` expiruje profilem `{ expire: 0 }`, **ne
  `'max'`** (stale-while-revalidate by první návštěvník po zapnutí dostal
  ještě běžný web). Přepnutí v adminu se tak projeví do ~5 s.
- **Přihlášený správce projde.** Proxy ověří `payload-token` přes
  `payload.auth` (výsledek drží 60 s na token) — podvržená cookie bránu
  neotevře. Náhled konceptu se zvlášť nepouští: otevírá ho přihlášený
  správce a cookie draft módu by šla podvrhnout.
- **Lišta pro správce**: layout prerenderovaných stránek neví, kdo se dívá,
  takže proxy průchozímu nastaví cookie `hc-maintenance-bypass` (ne
  `httpOnly`) a `MaintenanceNotice` se podle ní ukáže až na klientu. Po
  vypnutí režimu proxy cookie smaže.
- **HTML bez skriptů**: proxy vrací obsah `/udrzba` na cizí URL
  (`/zapasy`…), proto z něj vyřeže `<script>`. Kdyby se hydratoval,
  klientský router by v něm našel strom routy `/udrzba` pod jinou adresou.
  Stránka JS nepotřebuje. RSC požadavky klientského routeru dostanou 503 —
  router pak udělá plnou navigaci, která skončí na údržbové stránce.
- **Mimo bránu**: `/admin`, `/api`, `/internal`, `/next` (preview),
  `/health`, `/udrzba`, `/_next` a cokoli s příponou (sitemapy, `llms.txt`,
  legacy `*.html` — ty jen přesměrují na stránku, kterou brána zachytí).
- **Fail open**: chyba při čtení stavu web otevře. Nedostupná interní routa
  nesmí zavřít celý web; `fetchMaintenance` navíc chybu databáze spolkne.
- Přepnutí režimu **nezneplatňuje cache stránek** — layout stav nečte,
  takže se po vypnutí nemusí nic regenerovat.
- Fáze schématu: lokálně to dojede na `push`, do produkce jde migrace
  `20260821_053907_add_maintenance_mode` (tři sloupce na `site_config`).

Ověřeno na produkčním buildu s režimem zapnutým: veřejné stránky (statické,
ISR i dynamické) 503 bez `<script>`, přihlášený správce 200 + lišta,
podvržený `payload-token` 503, admin, `/health` a sitemapy 200, legacy
`*.html` 308.

## Prázdné stavy

`landing/ui/EmptyState.tsx` — jedna komponenta místo pěti různých
jednořádkových odstavců, které měl každý výpis vlastní. `actions` je
**povinné**: slepá ulička („Zatím tu žádné články nejsou.") je nejhorší
možná odpověď na aktivní filtr.

Zapojení: `PostsListGrid`, `GalleryGrid` (obojí přes `CardGrid empty`),
`ResultsList`, `FixturesRail` a widget `MatchesWidget`. Katalog všech
variant je na `/vzory/prazdne-stavy`.

- `frame="bare"` je pro vložení do karty, která už svůj rámeček má
  (widget Zápasy) — jinak by vznikla karta v kartě.
- `FixturesRail` bez zápasů vrací `null`, dokud nedostane `emptyState`.
  Výřez na home page se u dohrané sezóny má dál skrývat, na `/zapasy` by ale
  po hlavičce „Rozlosování" nenásledovalo nic a vypadalo by to jako chyba.
- Uppercase popisky pod kartami v handoffu (`Aktuality · filtr bez výsledků`)
  jsou anotace pro čtenáře designu, ne text pro návštěvníka. Žijí **jen**
  v katalogu `/vzory/prazdne-stavy`.
- `NextMatchWidget` zůstal záměrně mimo: jeho prázdný text je editovatelný
  v CMS a sedí v tmavé kartě s countdownem. `EmptyState` s ikonou a CTA je
  bílý a handoff pro tuhle situaci tmavou variantu nekreslí.

## Známé mezery

- SSR HTML stránky 404 je v dev režimu prázdné (`id="__next_error__"`)
  a obsah se dohydratuje na klientu. **Není to důsledek `error.tsx`** —
  ověřeno porovnáním s odebraným souborem. Chování v produkčním buildu
  ověřené není.
- 404 stojí na `SubpageShell`, takže si tahá navigaci a patičku z Payloadu.
  Při nedostupné databázi spadne i ona. Není to regrese (platilo to i dřív),
  ale u chybové stránky je to nešťastné.
- Na homepage vykresluje horní navigaci (`SiteNav`) blok `HeroModern`
  (`blocks/HeroModern/Component.tsx`). Když správce blok Hero v CMS odstraní,
  na homepage nebude navigace nahoře. Po scrollu (480 px) se objeví
  `StickyNav`, kterou `GlobalNav` vykresluje v `src/app/(landing)/layout.tsx`,
  ale horní lišta patří také tam. Podstránky mají `SiteNav` v `ArticleNav`.
- ~~`Dockerfile` nekopíruje `bun.lock`~~ — doplněno spolu s větví pro `bun`
  v install i build kroku; base image zvednutý na `node:24-alpine`, protože
  `payload-auditor` má `engines.node: ">=24"`.
- `tests/e2e/frontend.e2e.spec.ts` je nedotčená Payload šablona a padá už
  dnes — regresní síť pro navigaci neexistuje. Unit testy pokrývají jen čistou
  logiku (`navHref`, `isNavItemActive`, adaptér `navigationOverrides`).
- `matches.displayTitle` (titulek v adminu) odděluje týmy malým „x", web
  (`matchTitle`) „×". Hodnota je uložená, takže sjednocení znamená migraci
  dat všech zápasů a změnu hooku `matchDisplayTitle`; zatím se nevyplatí.

# Typografie — standardní škála Tailwindu

Od 15. 10. 2026 jede celý web na **výchozích velikostech písma Tailwindu**
(`text-xs` 12, `text-sm` 14, `text-base` 16, `text-lg` 18, `text-xl` 20,
`text-2xl` 24, `text-3xl` 30, `text-4xl` 36, `text-5xl` 48) s responzivními
prefixy, ne na vlastních px tokenech. Rozhodnutí uživatele: tokeny z
handoffu (13/15/17/21/26 px…) se k sobě nehodily a mezi stránkami se
míchaly.

Převod udělal skript jedna ku jedné (nejbližší krok):

| dřív | teď |
|---|---|
| `text-caption` 12 | `text-xs` |
| `text-meta` 13 | `text-sm` |
| `text-body` 15 | `text-sm md:text-base` |
| `text-lead` 17 | `text-lg` |
| `text-card-title` 21 | `text-xl` |
| `text-panel-title` 26 / `-lg` 30 | `text-2xl` / `text-3xl` |
| `text-section-title` 28 / `-md` 34 / `-lg` 38 | `text-3xl` / `text-4xl` / `text-4xl` |
| `text-claim` 32 / `-lg` 52 | `text-3xl` / `text-5xl` |
| `text-numeral-xs…2xl` 19–48 | `text-xl` … `text-5xl` |

- **Tučnost** běžného textu je o stupeň lehčí než v handoffu (rozhodnutí
  uživatele 15. 10. 2026 — web působil těžce a široce): text do
  `text-lg` má `font-bold` / `font-semibold` / `font-medium` místo
  `extrabold` / `bold` / `semibold`. `font-extrabold` patří nadpisům
  (`Heading.tsx`), skóre a číslům (`Numeral.tsx`) a jménům týmů v tabuli;
  tlačítka (`components/ui/button`) mají `font-bold`.
- Výjimky, které zůstávají tokeny (definované v `@theme`, registrované
  v twMerge): `text-eyebrow` (11px mikro-label verzálkami, Tailwind krok
  nemá), `text-watermark-*` (dekorativní obrysové nápisy 110–260 px)
  a **fluidní display škála** — `clamp()` mezi mobilem a desktopem, kterou
  Tailwind nevyjádří: `text-title-*` (nadpisy hero a podstránek), `text-score-*`
  (skóre), `text-hero-*`, `text-countdown*`, `text-contact-*`, `text-year`,
  `text-jersey*` a `text-error-code`.
- Staré tokeny (`text-caption` … `text-numeral-*`) jsou **smazané** z `@theme`
  i z registru twMerge (`src/lib/utils.ts`); poslední uživatel,
  `LandingFooter.tsx`, je převedený (odkazy `text-sm`, copyright `text-xs`).
  Třída, která by na ně zbyla, se tiše nevygeneruje, proto je hlídá pravidlo
  `no-legacy-font-token` v `scripts/check-tokens.mjs`.
- Výchozí velikosti Tailwindu nesou i `line-height`. Kde na řádkování
  závisí zarovnání (časová osa zápasu: `h-5 md:h-6` = řádek
  `text-sm` / `md:text-base`), musí se měnit spolu.
- `cn('text-sm md:text-base', className)` s jinou velikostí v `className`
  ponechá `md:text-base` (twMerge maže jen stejnou variantu). Komponenta,
  která velikost přebírá z props, má mít základní velikost bez
  responzivního prefixu, nebo ho přebít i v props.

# Responzivita — tři stupně, ne dva

Handoffy v `design_*/` jsou kreslené pro **1440px**. `md:` (768px) proto
**není** místo pro desktopovou hodnotu z handoffu; ta patří na `lg:` (1024px)
a mezi mobil a desktop se vkládá mezistupeň. Breakpointy projektu
(`@theme` v `src/app/globals.css`):

| varianta | šířka | k čemu |
|---|---|---|
| `3xs:` | 360 | zúžené řádky na malých telefonech; `max-3xs:` je `< 360` |
| `2xs:` | 400 | |
| `xs:` | 528 | Tréninky: karta přestane být přes celou šířku |
| `sm:` / `md:` / `lg:` / `xl:` / `2xl:` | 640 / 768 / 1024 / 1280 / 1376 | |
| `nav:` | 1280 | hlavní navigace: odkazy karty `hidden nav:flex`, burger `nav:hidden` |

Mikro-breakpointy (`3xs`, `2xs`, `xs`) jsou jen v `@theme`, bez
`@custom-variant`; arbitrární `min-[22.5rem]:` a spol. hlídá pravidlo
`no-arbitrary-breakpoint`. `nav:` je na 1280 (jako `xl`): textové odkazy
karty `SiteNav` jsou užší než dřívější pilulky (ty potřebovaly ~1330 px).

Pravidlo už dřív platilo pro svislý rytmus (`SectionShell`), navigaci
(odkazy `SiteNav` jsou `hidden nav:flex`), mřížky výpisů (`CardGrid`) a watermarky
(`Watermark` od `lg`). Od 22. 8. 2026 platí i pro **vnitřní odsazení
panelů**: každá zelená/bílá karta jede na `p-4.5 md:p-<mezistupeň>
lg:p-<handoff>`. Dřív skákaly rovnou (`p-4.5 md:p-13`), takže si na 768px
displeji braly okraje panelu až pětinu jeho šířky.

Doložení, že se desktop nezměnil: `node shot.mjs --bp=desktop` před a po,
`scrollHeight` v `report.json` musí sedět na pixel na všech routách.

Vodorovné zarovnání stránky drží tokeny `px-gutter` (odsazení od okraje,
14–40 px) a `max-w-page` (šířka celého webu, 1560 px) místo
`px-[clamp(…)]` a `max-w-[97.5rem]`; viz „Design tokeny".

**Tap targety na mobilu mají 44 px** (`max-md:`, na desktopu se ruší).
Zvětšuje se klikací plocha paddingem, ne písmo: odkaz v patičce `py-3`, drobečky
`-my-3.5 py-3.5` (padding a záporný margin se vyruší, lišta zabírá stejně místa),
ikony partnerů `size-11`, e-mail a telefony na kontaktu `py-2` / `py-3.5`. Odkaz
s „natažením" přes celou kartu (`StretchedLink`, titulky zápasů ve widgetu) měřák
hlásí jako malý, ale kliká se na celou kartu — není to chyba.

Tři opakující se pasti:

- **Vestavěné `.container` Tailwindu.** Generuje `max-width` pro **každý**
  `--breakpoint-*`, tedy i pro mikro-breakpointy pod `sm`, takže by se
  kontejner na displeji 360–639 px ořezal na 360 / 400 / 528 px. Projekt
  proto má vlastní `.container` (`@layer utilities` v `globals.css`) s
  `max-width: none` a šířkou od `sm` výš, která se přebíjí `@variant` bloky
  níž. Nový breakpoint, který má kontejner omezit, se tam musí doplnit
  ručně.
- **`minmax(<X>rem,1fr)` v `auto-fit` mřížce.** Když je `X` širší než
  vnitřek kontejneru (patička má na 320px displeji 256px), dráha kontejner
  přeteče a `overflow-hidden` obsah ustřihne. Píše se
  `minmax(min(<X>rem,100%),1fr)` — spadne na šířku kontejneru bez
  breakpointu. Platí v `Club`, `Stats`, `ContactForm` a `LandingFooter`.
- **`sizes` u fotek musí kopírovat tytéž zlomy jako mřížka.** Když se
  mřížka posune z `md:grid-cols-3` na `lg:grid-cols-3`, ale `sizes` zůstane
  `(max-width: 48rem) 100vw, 33vw`, tablet si tahá třetinové fotky do
  polovičních dlaždic.

# Design tokeny

Zdroj pravdy je `@theme` v `src/app/globals.css`. Komponenty se na hodnoty
odkazují utilitou, ne arbitrární hodnotou (`px-gutter`, ne
`px-[clamp(…)]`); hlídá to `scripts/check-tokens.mjs` (Husky `pre-commit`
a krok `check` v CI).

| skupina | tokeny | utility |
|---|---|---|
| spacing | `gutter` (okraj stránky/sekce), `gutter-tight` (PageCanvas tight, chyba 500), `gutter-nav` (lišta článku), `split-gap` (mezi sloupci dvousloupcového bloku), `hero-gap`, `hero-inset` (obsah hero přes fotku), `panel` (vodorovný padding velkého panelu), `panel-y` (svislý padding hlavičky zápasu) | `p-`, `m-`, `gap-`, `inset-`, `w-`, `h-`… (všechny spacing prefixy) |
| container | `page` (97,5 rem), `article` (51,25 rem — tělo článku a `RawHtml`) | `max-w-page`, `max-w-article` |
| tracking | `display` −0,06 em, `title-tight` −0,04, `title` −0,035, `heading` −0,03, `subheading` −0,02, `snug` −0,01; verzálky `caps-sm` 0,08, `caps-md` 0,12, `caps-lg` 0,16 (Eyebrow, Kicker) | `tracking-*` |
| leading | `copy` 1,55, `title` 1,02, `title-tight` 0,98, `heading` 1,15, `heading-tight` 1,05, `display` 0,9, `score` 0,82 | `leading-*` |
| radius | `card` 36, `section` 30, `panel` 28, `block` 26, `tile` 24, `thumb` 22, `row` 20, `badge` 18, `icon` 16, `field` 14, `item` 12, `chip` 8, `tag` 4 (px) | `rounded-*` |

Radius: holé `rounded` a výchozí stupně `sm`–`3xl` v landingu zakazuje
`no-default-radius`; `full` a `none` smí zůstat.

## Průhlednost na tmavém

Bílá s průhledností na tmavých a zelených plochách a přes fotky je žebřík
`on-contrast-*` (použitelný pro `text-`, `bg-`, `border-`, `divide-`
i `placeholder:`), ne `white/N`:

| stupeň | průhlednost | typické použití |
|---|---|---|
| `on-contrast` | 100 % | text a ikony na ploše `contrast` |
| `-strong` | 90 % | nejsilnější text, skleněné plochy |
| `-soft` | 80 % | hlavní text na tmavém |
| `-muted` | 70 % | meta text |
| `-subtle` | 60 % | popisky |
| `-faint` | 50 % | velmi tlumený text |
| `-ghost` | 40 % | obrys tlačítka, placeholder |
| `-line` | 30 % | linky a rámečky skla |
| `-glass` | 16 % | výplň skleněného tlačítka |
| `-wash` | 10 % | nejjemnější výplň, dělicí linka |

Černá je `scrim` (`bg-scrim/10`). Holé `white` a `black` s předponou
`text-`/`bg-`/`border-`… hlásí `no-white-black` i s hintem na správný token.
Žebřík nahradil 37 různých hodnot `white/N`; sousední stupně se slily s
odchylkou nejvýš ~5 procentních bodů.

## Utility a vzory v `globals.css`

- `bg-split` (90°) a `bg-split-diagonal` (135°): půlený podklad cihlová |
  zelená pro prohru po prodloužení/nájezdech (`Badge split`, čtvereček formy).
- `dot-grid`: tečkovaný vzor pro `DotGrid`. `--alpha()` je build-time funkce
  Tailwindu a v inline `style` ji prohlížeč nezná, proto vzor žije v CSS
  a komponenta nese jen třídu. Stejně jsou řešená šrafování (`hatch`,
  `hatch-white`, `hatch-lime`).

## shadcn vrstva je alias na značku

Proměnné shadcn (`--background`, `--primary`…) nemají vlastní paletu, jsou
to aliasy na značkové tokeny, takže tmavý režim (`--ds-*`) se přenáší sám:

| shadcn | značka | proč |
|---|---|---|
| `primary` | `club-dark` | bílý text na `club` má ~3,4 : 1, na `club-dark` ~5,1 : 1 (AA) |
| `ring` | `club` | u prstence stačí 3 : 1 pro netextové prvky |
| `destructive` | `danger` | |
| `border` | `--ds-line-mid` | |
| `input` | `--ds-line` | |

oklch „slate" vrstva ze šablony neexistuje; `components.json` je `new-york`
a `baseColor: slate` slouží jen pro `shadcn add`. Shadcn třídy
(`bg-primary`, `text-muted-foreground`…) patří jen do `components/ui`
a do šablonového frontendu, v landingu je zakazuje `no-shadcn-in-landing`.

## twMerge a nový token

`src/lib/utils.ts` (`extendTailwindMerge`) zná jen výchozí názvy Tailwindu.
Nový token se musí zapsat i tam: `--text-*` do skupiny `font-size`, `--spacing-*`,
`--container-*`, `--tracking-*` a `--leading-*` do `theme`. Bez toho by
`cn('px-gutter', 'px-4')` nechalo obě třídy (rozhodne pořadí v CSS) a `text-*`
token by se bral jako barva textu a zahodil by se vedle skutečné barvy.
**Radiusy jsou záměrně neregistrované:** registrace by změnila, která z dvojice
`rounded-*` v `cn()` vyhraje.

## `check-tokens`

Všechna pravidla jsou `error` (exit 1); přepínač `--strict` je no-op kvůli
starým voláním. Skenuje se celé `src/` včetně `components/ui`, jen generovaný
`payload-types.ts` se přeskakuje. Pravidla
`no-shadcn-in-landing`, `no-dark-variant-in-landing` a `no-default-radius`
platí jen v `src/landing/` a `src/app/(landing)/`. Výjimka:
`// token-check-ignore: <důvod>` na stejném nebo předchozím řádku; prázdný
důvod je pořád chyba.

| pravidlo | co hlídá |
|---|---|
| `no-raw-hex`, `no-rgb-literal`, `no-arbitrary-color-class`, `no-default-palette` | barvy mimo tokeny |
| `no-white-black` | `white`/`black` místo `on-contrast-*` / `scrim` |
| `no-arbitrary-radius`, `no-default-radius` | zaoblení |
| `no-arbitrary-font-size`, `no-legacy-font-token` | velikosti písma |
| `no-arbitrary-spacing`, `-tracking`, `-leading`, `-font-clamp`, `-breakpoint`, `-aspect` | arbitrární hodnota, kterou už pokrývá token nebo výchozí třída; hodnoty čtou z `@theme`, takže **nový token se začne hlídat sám** |
| `no-shadcn-in-landing`, `no-dark-variant-in-landing`, `no-pill-import` | vrstvy a zrušené moduly |
| `style-allowlist` | inline `style={{` jen v souborech z allowlistu |
| `theme-hex-parity` | `LANDING_COLORS` (`src/landing/tokens.ts`) se shoduje s `@theme` |
| `twmerge-font-size-parity`, `twmerge-theme-parity` | každý token je registrovaný v `src/lib/utils.ts` |

`LANDING_COLORS` je hex zrcadlo jen pro kontexty bez CSS proměnných (admin,
SVG `data:` URI, `global-error.tsx`, e-maily, `theme-color`); do komponent
se nikdy neimportuje.

# Sekce Tréninky (kolekce `trainings`)

Rozpis ledových hodin je tabulka nadcházejících termínů. Jeden dokument
kolekce `trainings` (admin **Hokej → Tréninky**) je jeden konkrétní termín,
např. „úterý 3. 11. 2026, 16:00–17:15, Muži + děti". Blok `landingTrainings`
(home sekce) i stránka `/treninky` jen kreslí nadpis a pod něj
`TrainingsTable`.

| pole | role |
|---|---|
| `date` | začátek (datum **a čas**, povinné, index); den v týdnu se z něj počítá, **neukládá se** |
| `endsAt` | volitelný konec; validace: musí být po začátku |
| `season` | relace na sezónu; při `create` bez hodnoty ji doplní hook podle data |
| `group`, `note` | štítek skupiny, drobná poznámka |
| `venue` | prázdné = web doplní `TRAININGS.defaultVenue` (`landing/content.ts`) |
| `joint` | „Zvýraznit" — tmavý řádek s lime štítkem |
| `hiddenOnWeb` | „Skrýt na webu" — zrušený trénink se nemaže |
| `title` | skrytý, odvozený („út 3. 11. 2026 · Muži + děti"), vždy se přepočítá |

| díl | kde |
|---|---|
| kolekce | `src/collections/Trainings.ts` (čtení veřejné, zápis přihlášený; sledovaná auditorem) |
| hook titulku a sezóny | `hooks/trainingHooks.ts` (`beforeValidate`), čisté funkce v `lib/trainings.ts` (`seasonStartYear`, `trainingTitle`, `startOfPragueDayIso`) |
| fetcher | `features/trainings/data.ts` → `fetchTrainingSessions` |
| mapování | `features/trainings/view/` (`toTrainingSession`, `buildTrainingMonths`; čisté, bez I/O) |
| tabulka | `features/trainings/components/TrainingsTable.tsx` (serverová, žádný klientský JS; prázdný stav `EmptyState`) |
| náhled | `/vzory/treninky` (ukázková data, noindex) |

- **Sezóna** začíná 1. srpna: měsíc >= 8 patří sezóně `startYear` = rok,
  jinak rok − 1; měsíc a rok se berou v Europe/Prague. Když sezóna s tímto
  `startYear` neexistuje, použije se `isCurrent`, jinak zůstane prázdná. Při
  úpravě se sezóna nepřepisuje.
- **Časová zóna.** `date` je `date` pole Payloadu jako `matches.date` (v DB
  UTC, v adminu čas prohlížeče); web formátuje vždy v Europe/Prague.
- **Cache.** `fetchTrainingSessions` je `cachedQuery` (klíč `trainings`, `v1`)
  s tagem `trainings-list` (`CACHE_TAGS.trainings`) a `revalidate: 3600`.
  Hranice „od dneška" (`startOfPragueDayIso`) se počítá **mimo** cache a
  vstupuje do klíče, takže dnešní trénink je vidět celý den a odehraný zmizí
  další den. Tag expiruje `revalidateTrainings` (`{ expire: 0 }`, `afterChange`
  i `afterDelete`, respektuje `disableRevalidate`); do `LANDING_CACHE_TAGS` se
  záměrně nepřidával. Mapování nese `venue` prázdné, výchozí místo doplňuje
  blok, aby se kvůli němu nemusela zvedat verze klíče.
- **Blok** je async Server Component: texty (`kicker`, nadpis, `perex`) čte
  z dokumentu, termíny z `fetchTrainingSessions`. Homepage ukáže jen
  `HOME_SESSIONS` (6) nejbližších termínů a pod tabulkou tlačítko
  „Celý rozpis tréninků" na `/treninky` (`routes.trainings`); tlačítko se
  bez termínů nezobrazí. `/treninky` (`spacing="content"`) ukazuje rozpis
  celý a bez velkého nadpisu sekce — `h1` je v hlavičce, věta z nadpisu
  zůstává jako úvodní řádek —, takže měsíční lišty tabulky jsou tam `h2`
  (`monthHeadingAs`), na home `h3`. Bez bloku na home se použijí texty
  z `content.ts`. Rozpis **není** v JSON-LD (volný text, `Event` bez
  `startDate` hlásí chybu).
- **Zrušená pole.** Dřívější pole `rows` a `defaultVenue` v bloku zrušila
  migrace `20261025_074956_trainings_drop_block_rows` (dropnutí tabulek
  `pages_blocks_landing_trainings_rows`, `_pages_v_…_rows` a sloupců
  `default_venue`; `down` vrací jen schéma). Patřily k nim i dřívější karty
  a pás z migrací `20260821_093653_trainings_cards` a
  `20260821_095556_trainings_drop_extras`.

## Pořadí nasazení

1. Migrace `20261025_070842_trainings_collection` **před buildem** (prerender
   `/treninky` a home čte tabulku `trainings`). Je aditivní: tabulka
   `trainings`, FK na `seasons` (`ON DELETE set null`), indexy a sloupec
   `trainings_id` v `payload_locked_documents_rels`.
2. Nasadit nový image, termíny zadat v adminu nebo importem
   (`scripts/seed/seed-trainings.ts`, pro produkci s `NODE_ENV=production`).
3. Destruktivní migrace `…_trainings_drop_block_rows` **až po nasazení**
   (starý build čte sloupce při každém čtení `pages`; viz „Nasazení →
   Migrace"). Před ní zálohovat obě tabulky `…_trainings_rows`.

# Vyskakovací okna (kolekce `popups`)

Okno na homepage (vánoční přání, turnaj, nová sezóna), které správce zakládá
v adminu (**Obsah → Vyskakovací okna**) a zapíná/vypíná přepínačem. Jeden
dokument je jedno okno; ukáže se vždy jen jedno.

| díl | kde |
|---|---|
| kolekce | `src/collections/Popups.ts` (čtení veřejnosti jen `active`, přihlášený vidí vše; sledovaná auditorem) |
| fetcher | `features/popups/data.ts` → `fetchPopups` (`cachedQuery`, klíč `popups` `v2`, tag `popups-list`, `revalidate: 3600`) |
| výběr okna | `features/popups/view/popup.ts` (`toPopupView`, `resolvePopupVariant`, `isPopupLive`, `pickPopup`; čisté, testované v `tests/int/popups.int.spec.ts`) |
| paměť | `features/popups/memory.ts` (`localStorage`, klíč `hc-popups`, mapa `{ id okna: verze }`) |
| chování | `features/popups/components/PopupModal.tsx` (klientská: výběr okna, paměť, časování); vykresluje ji `(landing)/page.tsx` jen když je zapnuté aspoň jedno okno a mimo draft mód |
| dialog | `features/popups/components/PopupDialog.tsx` (nativní `<dialog>`, `showModal`, `markSeen`); líný chunk, `PopupModal` ho načte přes `dynamic()` až po zpoždění okna |
| vzhledy | `PopupContent.tsx` (výběr vzhledu, `popupFrameClassName`, `popupLabelProps`) → `PopupCard`, `PopupPhotoFull`, `PopupSplit`, `PopupDark`, `PopupPoster`, sdílené díly `PopupParts.tsx`; bez hooků a bez `<dialog>` |
| katalog | `/vzory/vyskakovaci-okna` (všechny vzhledy staticky vedle sebe, noindex; obrázky jsou placeholdery v `public/vzory/`, povolené v `images.localPatterns`) |
| náhled v adminu | `admin.livePreview` v `Popups.ts` → `/vzory/nahled-okna?id=<id>` (`PopupLivePreview.tsx`, `useLivePreview`); okno se mění s psaním, ještě před uložením; vidět ho umí jen uložený dokument (potřebuje `id`) |
| seed | `scripts/seed/seed-popup.ts` (vánoce 2026, `variant: 'card'`, zakládá **vypnuté**; výchozí je nanečisto, zápis `--apply`) |

## Vzhledy (`variant`)

Správce volí v poli **Vzhled okna**; admin u každého vzhledu ukazuje jen
pole, která dávají smysl (`admin.condition`).

| hodnota | vzhled | bez fotky |
|---|---|---|
| `card` (výchozí) | fotka 3:2 nahoře, text pod ní | karta bez fotky |
| `photo-full` | celé okno je fotka (4:5, pod `sm` 2:3), text na přechodu `pine-deep` dole, skleněný křížek | → `card` |
| `split` | od `md` fotka vlevo a text vpravo, pod `md` jako karta | → `card` |
| `dark` | panel `bg-contrast`, `DotEyebrow`, lime tlačítko; fotka jen jako ztmavený pruh nahoře | tmavý panel bez pruhu |
| `poster` | celé okno je jeden obrázek s textem (Canva), neořezává se; s `ctaUrl` je celý obrázek odkaz | → `card` **bez** obrázku |

- **Fallback rozhoduje mapování** (`resolvePopupVariant` v `toPopupView`),
  `PopupContent` ho jen jistí pro ručně skládaná view (katalog). Plakát bez
  obrázku nebo bez `imageAlt` spadne na kartu bez obrázku (ořez by rozsekal
  jeho text); okno bez nadpisu, které neskončí jako plakát, `toPopupView`
  vrátí `null` a fetcher ho zahodí.
- **Nadpis není `required` v DB.** U plakátu je skrytý a Payload skrytá pole
  nevaliduje, ale `NOT NULL` by uložení plakátu shodilo na insertu. Povinnost
  hlídá `validate` (výchozí `text` s `required` mimo plakát). Plakát má
  povinný obrázek a `imageAlt` („Co je na plakátu"), který je zároveň `alt`
  obrázku, textem odkazu i jménem dialogu (`aria-label`). U ostatních
  vzhledů je fotka ozdobná (`alt=""`) a dialog pojmenovává nadpis.
- `PopupView` je unie podle `variant` (`PopupTextView | PopupPosterView`);
  změna tvaru zvedla klíč cache na `v2`.

## Živý náhled v adminu

Tlačítko **Náhled** u okna otevře panel s iframe `/vzory/nahled-okna?id=<id>`.
Co je na něm k vědění:

- **`id` v adresě je podmínka.** `useLivePreview` podle `initialData.id` volá
  `POST /api/popups/<id>` (s `X-Payload-HTTP-Method-Override: GET`), kde server
  doplní rozepsaná data a načte obrázek. Bez `id` je to `/api/popups/undefined`
  → 404 a náhled zůstane na hlášce „Vyplňte nadpis". Proto `admin.livePreview.url`
  přidává `?id=` a stránka ho čte ze `searchParams`.
- **Stránka sama žádná data nemá**, takže nemusí být za přihlášením a nic
  neuniká; je `noindex`. Cookie lišta (`#cc-main`) se v ní schová stylem,
  jinak by v iframe překryla náhled.
- **Kreslí `toPopupView` → `PopupContent`**, tedy včetně náhrad za chybějící
  fotku (velká fotka bez fotky je karta). Bez `<dialog>`, paměti a zpoždění.
- Náhled se po ručním obnovení samotného iframe znovu nenaplní; stačí obnovit
  admin.
- V lokálním dev stavu musí `NEXT_PUBLIC_SERVER_URL` (`localhost:3000`) sedět
  s portem, na kterém admin běží, jinak míří iframe jinam a cookie přihlášení
  neprojde (`csrf`).

## Dopad na rychlost

Okno nesmí zpomalit homepage (naměřeno na produkčním buildu `next build`,
22. 12. 2026):

- **TTFB se nemění.** `/` je statická ISR stránka, okna čte tagovaná cache
  (`fetchPopups`), žádný dotaz při requestu. Chyba čtení (chybějící tabulka
  před migrací, výpadek DB) se zachytí ve `fetchPopups`, vrátí `[]` a
  stránka se vyrenderuje bez okna; výjimka se nezacachuje.
- **Bez zapnutého okna nejde na stránku nic navíc.** `page.tsx` vykreslí
  `PopupModal` jen při `popups.length > 0`, takže v RSC payloadu ani HTML
  není odkaz na klientskou komponentu. Kód `PopupModal` (výběr okna, paměť,
  ~0,75 kB gzip) ale leží v chunku, který stránka stahuje tak jako tak;
  Turbopack ho do chunku seskupí podle route, ne podle podmíněného renderu.
- **Dialog je líný chunk** (`PopupDialog` + vzhledy + `Button` + ikona,
  8,6 kB raw, ~2,7 kB gzip) a v HTML homepage není. `PopupModal` ho stahuje
  (`loadDialog()`) až po uplynutí `delaySeconds` a jen tomu, komu se okno
  skutečně ukáže: kdo ho už viděl nebo nemá `localStorage`, ho nestahuje
  vůbec. Fotka okna se stahuje až s vykreslením dialogu, takže nesoutěží
  o LCP.
- Při změně `PopupModal` / `PopupDialog` hlídat, aby `PopupModal` neimportoval
  nic z `PopupContent`, `PopupParts`, `components/ui` ani ikony staticky —
  jinak se těžká část vrátí do hlavního balíčku. Ověření:
  `grep -l showModal .next/static/chunks/*.js` a porovnat se `script src`
  v `.next/server/app/index.html`.

## Co se rozhoduje kde

- **Server** vrací všechna zapnutá okna **i s daty** `startsAt` / `endsAt`.
  Období se nefiltruje v cache: `new Date()` by v ní zamrzlo (pravidlo 3
  v „Cache a renderovací režimy") a homepage zůstává statická.
- **Klient** v `useEffect` vybere okno (`pickPopup`): aktuální, neviděné
  v téže verzi, nejvyšší `priority`, při shodě vyšší id. Server kreslí `null`,
  takže se při hydrataci nic nerozchází.
- **Zapamatuje se v okamžiku zobrazení**, ne zavření: kdo odejde přes tlačítko,
  nesmí okno při návratu dostat podruhé. Zobrazení znovu vynutí zvýšení pole
  `version`; oprava překlepu verzi měnit nemusí (proto se nepoužívá
  `updatedAt`).
- **Bez `localStorage`** (zablokované úložiště) se okno **neukáže**; bez paměti
  by se ukazovalo při každé návštěvě. Klíč `hc-popups` je funkční úložiště,
  souhlas nepotřebuje, ale je popsaný na `/cookies`.
- **Neplatné datum** v `startsAt` / `endsAt` znamená „neukazovat".

## Okno nezávisí na cookie liště

Okno se ukáže po zpoždění (`delaySeconds`) každému, kdo ho ještě neviděl,
bez ohledu na cookie lištu (rozhodnutí uživatele 22. 12. 2026). Dřív čekalo na
`cc:onFirstConsent` a kdo lištu nevyřídil, ho nikdy neviděl (na produkci se to
projevilo hned po zapnutí prvního okna); ani čekání s horní mezí 8 s
nevyhovovalo, takže se vazba na lištu zrušila úplně. Okno na kategorii souhlasu
nezávisí (nic nesleduje) a klíč `hc-popups` je funkční úložiště.

Okno a lišta se proto mohou sejít. `<dialog>` je v top layer a `showModal()`
dělá zbytek stránky inertním, takže lišta je pod oknem nepřístupná, dokud se
okno nezavře; pak jde vyřídit normálně. Nic se tím neztrácí (souhlas se
neuděluje potichu a lišta zůstává), jen je potřeba jeden klik navíc.

**Past při ručním testu:** knihovna má výchozí `hideFromBots: true`, takže
v automatizovaném prohlížeči (`navigator.webdriver === true`) lištu vůbec
nevytvoří. Při testu s lištou je potřeba před načtením stránky přepsat
`navigator.webdriver` na `false`.

## `<dialog>` a Tailwind

Okno je nativní `<dialog>` + `showModal()`: focus trap, Esc, inertní pozadí
i vrácení fokusu bez JS navíc (Radix Dialog by do bundlu homepage přidal
desítky kB). Preflight Tailwindu nuluje `margin`, a tím i centrování, které
dialogu dává prohlížeč; proto má `m-auto`. Klik na zatemnění se pozná podle
`event.target === event.currentTarget`, což funguje jen s `p-0` na dialogu
a vlastním obalem obsahu. Fotka je ozdobná (`alt=""`), význam nese nadpis;
výjimkou je plakát (viz „Vzhledy").

## Nasazení

- Migrace `20261222_165140_popups_collection` **před buildem** (prerender
  homepage čte tabulku `popups`). Je aditivní: enum `enum_popups_variant`
  (výchozí `card`), tabulka `popups`, FK na `media` (`ON DELETE set null`),
  indexy a sloupec `popups_id` v `payload_locked_documents_rels`; `down` je
  odstraní. Pořadí v `down` je upravené ručně: vygenerovaný kód nejdřív
  smazal tabulku s `CASCADE` (a s ní FK) a následné odebrání FK pak padalo.
  Ověřeno `up` → `down` → `up` na kopii lokální databáze.
- Po nasazení spustit seed, vyplnit fotku v adminu a okno zapnout. Uložení
  v adminu expiruje tag `popups-list` hned (`revalidatePopups`, `{ expire: 0 }`).

## Neověřeno a mimo rozsah

- Fotky a plakát se lokálně zkoušely jen s testovacími médii nahranými do
  kopie databáze (placeholdery z `public/vzory/`), ne se skutečnou fotkou
  z utkání.
- Lokální ruční test: dev server otevírat na `http://localhost:…`, ne
  `127.0.0.1` — Next 16 v devu odmítne HMR websocket z jiného originu
  a stránka se pak vůbec nehydratuje (okno se neukáže).
- Uložení v adminu → okamžité obnovení homepage se netestovalo; hook je
  stejná továrna jako u tréninků.
- Okno je jen na homepage; zobrazení na dalších stránkách by chtělo pole
  `showOn` a vykreslení v layoutu.

# Synchronizace VČHL (ahl.cz)

Zápasy, výsledky, tabulka, branky a sestavy se z ahl.cz stahují automaticky.
AHL **vždy vyhrává** — synchronizovaná pole jsou v adminu jen pro čtení.

| co | kde |
|---|---|
| ovládací panel (spustit, nanečisto, historie, varování) | admin **Hokej → Synchronizace VČHL** (`/admin/vchl-sync`, `components/admin/VchlSync/`) |
| nastavení (části, frekvence, notifikace) | global `vchl-sync` (`globals/VchlSync/`) |
| historie běhů | kolekce `vchl-sync-runs` (Systém, read-only, retence 60 dní) |
| endpointy panelu | `POST /api/vchl-sync/run`, `GET /api/vchl-sync/status` (`endpoints/vchlSync.ts`, jen přihlášený) |
| job | `src/jobs/vchlSync/` (`task.ts`, `run.ts`, `isDue.ts`, `sync/*`) |
| klient a parsery AHL | `src/ahl/` (jsdom, fixtury v `tests/fixtures/ahl/`) |
| revalidace | `POST /internal/revalidate` (`app/internal/revalidate/route.ts`) |

## Tick, ne frekvence v configu

Frekvence cronu je v Payloadu statická, a správce ji chce měnit bez redeploye.
Cron proto tiká pevně **každých 5 minut** (`VCHL_CRON = '0 */5 * * * *'` —
u šestipolového výrazu je první pole vteřina) do fronty `vchl` a o tom, jestli
se opravdu synchronizuje, rozhoduje `runVchlSync` podle globalu:

- vypnuto (`enabled`) nebo nic na řadě → konec, **nezapíše se nic**;
- *zápasový režim*: od začátku zápasu Čestic po `matchdayWindowHours`
  (48 h), dokud zápas není odehraný se zápisem → každých
  `matchdayIntervalMinutes` (15);
- *klidový režim*: jinak každých `idleIntervalHours` (6);
- po `error` se zkouší znovu v rychlém intervalu (`isDue.ts`, tolerance 1 min
  kvůli pětiminutové mřížce).

**Tick nesmí nic zapisovat.** Auditor loguje `afterChange` globalů i kolekcí,
takže uložení stavu do globalu by přidalo 288 záznamů denně. Stav žije jen
v `vchl-sync-runs` (auditor ji vynechává) a záznam vzniká jen při skutečném
běhu. Zápis do `matches` / `players` / `seasons` jde jen tam, kde diff našel
změnu — druhý běh nad stejnými daty musí skončit „0 změn" a bez záznamu
v Auditním logu. Zápisy jdou s `context: { disableRevalidate: true }`.

Zámek proti souběhu cronu a ručního běhu je **in-process** na `globalThis`
(`Symbol.for('hccestice.vchlSync.lock')`; modulová proměnná by se v devu
rozdvojila, Turbopack bundluje instrumentation a route handlery zvlášť).
Platí jen pro **jednu instanci**. Zámek drží token běhu: `finally` ho uvolní
jen tomu, kdo ho převzal, takže visící běh po 15 min (kdy se zámek ignoruje)
nepustí třetí souběžný.

Při **rolling deployi** mohou krátce běžet dva procesy (starý a nový), každý
s vlastním zámkem a vlastním cronem — to je stejná situace jako škálování.
Chrání jen `unique` indexy na `ahl.matchId` a `ahlPlayerId` (souběh zápis spíš
shodí, než zdvojí zápas nebo hráče s ID z AHL). **Nechrání** hráče párované
jménem (`ahlPlayerId` ještě není), soupeře (`opponents` se zakládají podle
názvu) ani koncepty reportáží (`ahl.draftPostCreated` se zapisuje až po
založení) — tam souběh může vyrobit duplikát, který se čistí ručně.

## Past s crony: po deployi se samy nespustí

`_initializeCrons()` běží jen při `getPayload({ cron: true })` — a to volá
jen `initReq` z `@payloadcms/next` (request do adminu nebo API;
`payload/dist/index.js:462`). Frontend volá `getPayload({ config })` bez
cronu a `/health` Payload nevolá vůbec, takže po každém redeployi cron stojí,
dokud někdo neotevře admin. Platilo to i pro úklid auditního logu.

Řeší to `src/instrumentation.ts` → `startPayloadCrons()`
(`jobs/vchlSync/startCrons.ts`). Spouští se jen když:

- `NEXT_RUNTIME === 'nodejs'`,
- `NEXT_PHASE !== 'phase-production-build'` (ne při prerenderu na runneru),
- `PAYLOAD_CRON !== 'off'` — vypínač pro lokální vývoj a CI; `jobs.shouldAutoRun`
  ho hlídá podruhé, protože `initReq` z requestu do adminu cron nastartuje taky.
  V produkci nenastavovat.

Bez `await` a s chytáním chyb (Sentry tag `vchl.stage: startup`), aby start
serveru nečekal na databázi ani nespadl.

## Revalidace přes `/internal/revalidate`

`revalidateTag` / `revalidatePath` z cronu (mimo request) padají na
`Invariant: static generation store missing` — chybí `workAsyncStorage`
(`next/dist/server/web/spec-extension/revalidate.js`). Job proto po zápisu
jednou zavolá interní route handler, uvnitř kterého store existuje
(`jobs/vchlSync/revalidate.ts`). Ruční běh jde stejnou cestou, aby se
nelaďila dvě chování.

- Volá se na **`127.0.0.1:$PORT`**, ne `localhost` (standalone poslouchá jen
  IPv4, viz healthcheck v Nasazení).
- **`CRON_SECRET` je v produkci povinný.** Bez něj handler vrací 401 a job
  revalidaci přeskočí (varování v logu) — data se zapíšou, ale web se obnoví
  až po vypršení cache. Autorizace `Authorization: Bearer <CRON_SECRET>`
  s `timingSafeEqual`.
- Selhání revalidace běh neshodí (data jsou zapsaná).
- Handler leží mimo route groupy a je `force-dynamic`, takže nad ním není
  `loading.tsx` (viz „Cache a renderovací režimy").

## Idempotence: klíče

| entita | klíč z AHL | uloženo v | poznámka |
|---|---|---|---|
| zápas | `zapasid` | `matches.ahl.matchId` (unique) | stabilní od rozpisu po výsledek; zápas bez ID se napoprvé spáruje podle sezóna + den + soupeř |
| hráč | `hracid` | `players.ahlPlayerId` (unique) | stabilní **napříč ročníky**; záloha je normalizované jméno, při shodě víc hráčů se nespáruje a zapíše varování |
| ročník | `souteznirocnikid` | `seasons.ahl.competitionYearId` | **mění se každý ročník** |
| tým Čestice | `ucastniksouteznihorocnikuid` | `seasons.ahl.participantId` | **mění se každý ročník**, stabilní ID klubu AHL nemá |
| soupeř | jen názvy | `opponents.aliases[]` | neznámý se založí a zapíše varování; hardcode `LEGACY_ALIASES` v `sync/opponents.ts` slouží jen k prvnímu naplnění |
| branky, sestava, tabulka, tresty, statistika zápasu | žádné | pole uvnitř dokumentu (`matches.goals` / `lineup` / `penalties` / `stats`) | **přepisují se celé**, jen když se normalizovaný snapshot liší od DB; tresty soupeře bez hráče (`side: 'opp'`) |

- ID ročníku a týmu patří k **sezóně**, ne do globalu. Prázdná se doplní
  autodetekcí (ročník je `<option selected>`, tým je odkaz `ucastnici/?…uid=`
  u „Čestice") — umí jen **aktuální** ročník; 1. ročník (2025/26: 973 / 8650)
  doplnila migrace.
- **Odpojení zápasu od AHL**: smazat `ahl.matchId`. Pole se odemknou
  a synchronizace zápas přestane znát **natrvalo**. Přátelák nebo turnaj bez
  `matchId` je plně editovatelný. Legacy párování (podle dne a soupeře) bere
  jen zápasy, které job nikdy nezapsal (`ahl.syncedAt` prázdné); zápas
  s `syncedAt` a bez `matchId` je odpojený a blokuje založení nového zápasu
  se stejným dnem, stranou a soupeřem — job zapíše jen varování typu `other`
  („odpojen správcem, přeskočen"). Znovu připojit = vrátit ID ručně.
- Zamčení řeší field access `access/notSyncedFromAhl.ts`
  (`update: ({ doc }) => !doc?.ahl?.matchId`). Job píše přes Local API
  (`overrideAccess: true`), takže ho to nebrzdí. Podrobnosti, proč to při
  `create` funguje, jsou v komentáři souboru.
- Zápas, který z AHL zmizel (není v rozpisu ani ve výsledcích), se **nemaže,
  ale skryje na webu** (`matches.hiddenOnWeb`; příklad: Skuteč)
  a zapíše se varování `missing-on-ahl`. Jen když jsou stažené oba výpisy
  a jen do `MAX_HIDDEN_PER_RUN` (3) zápasů na běh — víc zmizelých najednou je
  skoro jistě chyba zdroje, pak se nic neskrývá (varování `ref: bulk`). Ruční
  zápasy bez `ahl.matchId` se neskrývají nikdy. Skrytí synchronizací nese
  příznak `ahl.hiddenBySync`; když se zápas na AHL vrátí, `writeMatch` ho
  odkryje, ale **ručně skrytý** (bez příznaku) zůstane skrytý. Správce zápas
  vrací zrušením „Skrýt na webu" v adminu. Pravidla pro skrytý zápas:
  - každý veřejný dotaz na `matches` přidá `VISIBLE_MATCH`
    (`lib/matchVisibility`: `hiddenOnWeb not_equals true`, bere i `NULL`); detail
    `/zapasy/[slug]` dá 404, zápas zmizí z výpisů, widgetů, formy, statistik
    hráčů, `generateStaticParams` i odkazů z reportáží;
  - veřejné REST/GraphQL, sitemapy a `llms.txt` (čtou s `overrideAccess: false`)
    ho nevidí díky `access.read` kolekce (přihlášený správce ano) — Local API
    ve fetcherech access nepoužívá, proto tam filtr patří výslovně;
  - nový fetcher zápasů bez `VISIBLE_MATCH` je chyba;
  - migrace `20261029_055349_hidden_on_web` (aditivní: dva sloupce a index na
    `matches`) **před buildem**.
  Neznámý hráč se zakládá jako `active: false`; existujícímu se doplní jen
  `ahlPlayerId` a prázdné číslo (jméno a fotka zůstávají ruční).

## Zvláštnosti HTML na ahl.cz

Žádné API ani iCal, jen HTML v UTF-8. Co překvapí:

- **Neexistující zápas vrací HTTP 200** s chybovou stránkou, takže stav
  nestačí; parser hlásí `AhlParseError`, když chybí `#zapas_full_portlet_inner_box`.
- **Třída `neni_zapis` ve výsledcích je nespolehlivá.** `hasReport` proto
  bere z detailu zápasu, ne z výpisu.
- **Rozhodující nájezd je zapsaný jako branka v 60:00** a započítá se
  střelci. V CMS se značí `strength: 'SN'`, v textu konceptu „nájezd".
- **`R` v tabulce je prohra v prodloužení/nájezdech** (sloupec `otLosses`),
  `VP` je výhra v prodloužení.
- **`scoreAfter` v CMS je NAŠE:SOUPEŘ**, na AHL domácí:hosté (`flipScore`
  v `sync/matchDetail.ts`).
- **Popisky play-off se liší mezi výpisem a detailem**; fázi odvozuje
  `phaseFromCompetition` (`ahl/parse/dom.ts`) normalizací a regexem, ne
  přesnou shodou.
- **Tabulka Tresty** se ukládá za oba týmy (`matches.penalties`, pole `side`),
  ale u soupeře **bez hráče**: jen čas, minuty, druh a důvod (rozhodnutí
  uživatele 7. 12. 2026 — jméno hráče cizího klubu web nepotřebuje, tak ho
  ani nedrží; do 7. 12. se tresty soupeře neukládaly vůbec). Řádek nese jen **kód týmu**
  (`CES`, `ZH`), který nejde spárovat s názvem týmu, takže se strana určuje
  postupně: `hracid` hráče v sestavě → mapa kód→strana odvozená z branek →
  doplnění druhého kódu (`resolveSides` v `ahl/parse/match.ts`). Když stranu
  určit nejde, parser hodí `AhlParseError` a detail se přeskočí (běh nezapíše
  trest na špatnou stranu). „2 - Menší trest" se rozloží na minuty + druh;
  neznámý formát nechá surový text místo hádání.
- **Statistika zápasu** je na AHL domácí:hosté (ověřeno proti počtu trestů),
  v CMS NAŠE:SOUPEŘ (`stats.*Ours` / `*Opp`). **Střely se neberou**: 0:0 tam
  znamená „nevyplněno", ne žádné střely.
- Součet minut našich trestů se kontroluje proti `TM` v sestavě; neshoda
  zapíše varování typu `other` s `ref` `pim:<id>`.
- **Nečitelná tabulka Tresty neblokuje branky ani sestavu.** Parser pak vrátí
  `penalties: null` + `penaltiesError`; uložené tresty zůstanou beze změny,
  minutová kontrola se přeskočí a vznikne varování `other` s `ref`
  `penalties:<id>`. `detailVersion` se i tak zvedne (radši chybějící tresty
  u jednoho zápasu než nekonečné opakované stahování; čerstvý zápas se
  stejně stahuje 7 dní).
- Kód `OK - Trest do konce utkání` nemá v textu minuty, počítá se jako 20 min
  do `TM` (`PENALTY_CODE_MINUTES` v `ahl/parse/match.ts`), aby součet seděl.
- **Sestava i tresty se ukládají v kanonickém pořadí** (sestava podle čísla
  a jména, tresty podle času v sekundách a jména). AHL u shody příjmení
  (dva Javůrkové, dva Vašatové) pořadí nedrží, a `normalize` v `diff.ts`
  pořadí řádků zachovává — bez řazení by diff hlásil falešnou změnu
  a zbytečný zápis do Auditního logu. Při prvním běhu po nasazení se proto
  může jednou přepsat `lineup` zápasů uložených v původním pořadí.
- Jména: v zápisu „Sajdl, Lukáš", jinde „Kapucián Vojtěch   S" s příponou
  `JUN`/`S`/`SDor` (`ahl/names.ts`) — proto je klíčem `hracid`.
- Klient (`ahl/client.ts`): vlastní User-Agent, timeout 15 s, 1 retry, 400 ms
  mezi požadavky. Když parser nenajde očekávané řádky nebo sloupec, běh skončí
  `error` a **nic se nezapíše ani nesmaže**.

Detail zápasu se stahuje pro odehrané zápasy mladší než `RECENT_DAYS = 7`
(pozdní opravy zápisu) a pro starší odehrané zápasy **bez zápisu jen při
ručním/nanečisto běhu**. Cron tik (`trigger: 'cron'`) starší zápasy bez
zápisu nestahuje — zápas, který AHL nikdy nezapíše, by se jinak stahoval při
každém tiku. Ruční běh ho dotáhne a `hasReport` se nastaví z detailu
(`shouldFetchDetail` v `sync/matches.ts`). Další pravidla zápisu zápasu:
`played` se bez skóre ve výpisu nevrací na `scheduled`; `venue` z výpisu se
nastaví jen novému zápasu nebo prázdné hodnotě; doplnění času u zápasu
založeného na půlnoc (`00:00`) není „přeložení" (`isReschedule`).

Zápas **se zápisem zpracovaným starší verzí** se stáhne znovu při jakémkoli
triggeru, i cron tiku (`ahl.detailVersion` < `DETAIL_VERSION` v
`sync/matchDetail.ts`; `null` = verze 1). Je to jednorázový backfill po
nasazení nové vlastnosti — zhruba jeden požadavek na odehraný zápas aktuální
sezóny (`isCurrent`; starší sezóny job nesyncuje) —, po zápisu verze sedí
a zápas se zase přestane stahovat. Probíhá při prvním skutečném (due) běhu
se zapnutou synchronizací (`enabled`) a zapnutými částmi Výsledky + Detail
zápasu — nebo ručním „Spustit teď". **Konstantu zvýšit, kdykoli se ze zápisu
začne brát nové pole**, jinak ho už odehrané zápasy nikdy nedostanou.

## Sentry, notifikace, koncept reportáže

- **Cron monitor `vchl-sync-tick`** (`Sentry.withMonitor` v `task.ts`) dostává
  check-in z **každého** tiku, i prázdného. Hlídá, že plánovač vůbec běží
  (past výše), a nezávisí na `enabled`, takže vypnutí v adminu nespustí falešný
  poplach. Bez `NEXT_PUBLIC_SENTRY_DSN` je vše no-op.
- Fingerprinty (`jobs/vchlSync/sentry.ts`): rozbité HTML →
  `['vchl-parse', stránka]` (jedno issue místo 288 denně); varování →
  `['vchl-warning', typ, ref]`, do Sentry jen **nová** oproti poslednímu
  běhu, který skončil `ok`/`partial` (`error` běh varování nemá); selhání
  stahování (`AhlFetchError`) → `['vchl-fetch', <typ stránky>]`. Celý běh je
  jeden kořenový span `vchl.run`. Při `trigger: 'dry'` se do Sentry neposílá
  nic (jen log a výsledek).
- **Notifikace** (`notify.ts`, šablona `email/templates/vchlSync.ts`):
  selhání se hlásí **jen při přechodu** — když série `error`/`partial` dosáhne
  přesně `failureThreshold` (2) —, pak jednou „obnoveno". Jinak by v zápasovém
  režimu šlo 96 mailů denně. Noví hráči a soupeři se porovnávají s posledním
  úspěšným během (`ok`/`partial`). Prázdní adresáti = `siteConfig.contactEmail`. Odkazy v mailech skládá
  `getServerSideURL()` → `NEXT_PUBLIC_SERVER_URL`.
- **Koncept reportáže** (`sync/draftPost.ts`): `_status: 'draft'`, jen když
  zápas právě přešel do „odehráno se zápisem" a je mladší než 7 dní. Řídí se
  příznakem `ahl.draftPostCreated`, ne stavem, takže smazaný koncept se znovu
  nezaloží. `match.report` se **nenastavuje** — karta zápasu by odkazovala na
  nepublikovaný článek.

## Nová sezóna

1. V adminu založit sezónu a u ní zaškrtnout `isCurrent`.
2. ID ročníku a týmu **nevyplňovat** — doplní je autodetekce při prvním běhu
   (nebo tlačítko **Autodetekovat** na stránce Synchronizace VČHL). Sezóna, která
   už má obě ID, se přepíše jen po potvrzení (`/detect` bez `overwrite: true`
   vrací 409) — mezi sezónami AHL ukazuje ještě starý ročník.
3. Spustit „Nanečisto" a zkontrolovat diff, pak „Spustit teď".

## Nasazení

- Migrace `20261014_114308_vchl_sync` **před buildem** (viz Nasazení →
  Migrace). Je aditivní; přidává tabulky `vchl_sync*`, `matches_goals`,
  `matches_lineup`, `opponents_aliases`, sloupce `ahl_*`, enumy `payload_jobs`
  (task `vchlSync`) a datový krok (sezóna `2025-2026` → 973 / 8650).
  `down` vrací vše včetně sloupců, ale ne hodnoty ručně doplněné po migraci.
  Ověřeno `up` → `down` → `up` na čisté kopii schématu z `main`.
- Migrace `20261014_134131_vchl_penalties` **před buildem**, stejně jako
  předchozí. Je aditivní: tabulka `matches_penalties` (FK na `matches`
  s `ON DELETE cascade` a na `players` s `set null`), sloupce `stats_*`
  a `ahl_detail_version` na `matches`; na existující `matches` nepřidává žádné
  `NOT NULL` (nová tabulka polí má standardní `NOT NULL` na `_order`,
  `_parent_id` a `id`). `down` je odstraní. Backfill neproběhne sám po
  nasazení: zápasy se zápisem verze 1 se znovu stáhnou při prvním skutečném
  (due) běhu se zapnutou synchronizací a částmi Výsledky + Detail zápasu,
  nebo ručním „Spustit teď" (viz `DETAIL_VERSION`). `matches` nemá verzování, takže
  `_matches_v` tabulky nevznikají.
- Env v Coolify: **`CRON_SECRET`** (povinný, viz výše), `NEXT_PUBLIC_SERVER_URL`
  (odkazy v mailech; zapéká se do buildu), `PAYLOAD_CRON` **nenastavovat**,
  `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` jen pro upload source
  map při buildu (monitor cronu a chyby jdou přes DSN).
- Jednorázový backfill (spárování existujících zápasů, branky, sestavy) je
  ruční „Spustit teď" po nasazení; `enabled` je ve výchozím stavu vypnuté.
- Cron běží uvnitř Node procesu — víc instancí znamená víc tiků (viz zámek).
- Migrace `20261014_150444_match_slug` **před buildem**, stejně jako
  předchozí (prerender `/zapasy/[slug]` čte sloupec `slug`). Je aditivní:
  nullable sloupec `matches.slug`, SQL backfill pro existující zápasy
  (`YYYY-MM-DD-<opponents.slug>`, den v Europe/Prague, kolize `-2`, `-3`…)
  a až potom unikátní index `matches_slug_idx`. Kolize shodí migraci, ne
  běžící web. `down` index i sloupec odstraní.
- Migrace `20261207_151452_opp_penalties` **před buildem**. Je aditivní:
  enum `enum_matches_penalties_side` a sloupec `matches_penalties.side`
  s `DEFAULT 'ours'`, takže existující tresty (dosud jen naše) dostanou
  správnou stranu bez backfillu. Tresty soupeře doplní `DETAIL_VERSION` 3
  při prvním skutečném (due) běhu nebo ručním „Spustit teď" — zápasy
  aktuální sezóny se zápisem se stáhnou znovu.

# Detail zápasu

`/zapasy/[slug]` — jeden zápas: hlavička s tabulí, časová osa „Průběh
zápasu" ve stylu Livesportu a karta reportáže.

| co | kde |
|---|---|
| route | `src/app/(landing)/zapasy/[slug]/page.tsx` (SSG + ISR 600 s, `generateStaticParams`, `notFound()`) |
| výpis | `src/app/(landing)/zapasy/(vypis)/` (`page.tsx` + `loading.tsx`) |
| fetchery | `src/landing/features/matches/data/matchDetail.ts` (`fetchMatchDetail`, `resolveReport`, `fetchMatchSlugForPost`, `fetchMatchSlugs`) |
| view-model | `src/landing/features/matches/view/matchDetailView.ts` (čisté mapování, `pickReport`), `matchEvents.ts` (branky a tabule, sdílené s hero reportáže), `matchFormat.ts` (jediný zdroj pravidel zápasu: `orient` NAŠE:SOUPEŘ → domácí:hosté, `ScoreSuffix`, `SUFFIX_NOTE`, `outcomeNote`, `sideLabel`), `fixturesLayout.ts` (`pickLayout` pro `FixturesRail`) |
| komponenty | `src/landing/features/matches/components/*` (`MatchHeader`, `MatchTimeline`, `MatchReportCard`, `MatchJsonLd`), `src/landing/features/matches/components/MatchScoreboard.tsx` |
| slug | pole `matches.slug`, hook `src/hooks/matchSlug.ts`, helpery `src/lib/matchSlug.ts` a `slugifyCs.ts`; soupeře pro slug i titulek načítá `src/hooks/resolveOpponent.ts` (jednou na uložení, paměť vázaná na `req`) |
| sitemapa | `src/app/(landing)/(sitemaps)/matches-sitemap.xml/route.ts` |

## Slug

Formát `YYYY-MM-DD-<opponents.slug>` (den v Europe/Prague), např.
`2025-10-12-hc-zdar`; zápas bez soupeře dostane jen den. Generuje ho
`beforeChange` hook **jednou**, dokud dokument slug nemá. Při přeložení
zápasu ani přejmenování soupeře se **nemění** — odkaz, který už někdo
sdílel, má dál vést na tentýž zápas. Cenou je, že ve slugu může zůstat
zastaralé datum; je to záměr, ne chyba. Pravidla:

- Kolize (stejný den a soupeř, např. turnaj) dostane příponu `-2`, `-3`…
  (`uniqueSlug`). Stejnou logiku musí mít SQL backfill v migraci — formát
  měnit na obou místech.
- Ručně upravený slug se při uložení očistí (`slugifyCs`). Prázdné pole
  — i takové, ze kterého po očištění nic nezbude („???") — znamená
  „vygeneruj znovu". Ruční změna slugu rozbije už sdílené odkazy (stará
  adresa dá 404, přesměrování se nezakládá); upozorňuje na to popis pole.
- `slugifyCs`, **ne** `slugify` z Payloadu: ten zahazuje písmena
  s diakritikou celá (`Žamberk` → `amberk`), kdežto soupeři mají slug
  `sk-zamberk`. Proto `Opponents` předává `slugField({ slugify })` vlastní
  funkci nad `slugifyCs` (`HC Žďár` → `hc-zdar`, ne `hc-r`) a hook zápasu
  slug soupeře ještě jednou očistí. Existující slugy soupeřů se tím nemění
  (`slugifyCs(name)` dává tentýž výstup, ověřeno nad DB).
- Duplikát zápasu v adminu slug **nedědí**, je `unique`. `beforeDuplicate`
  na poli slug proto vrací **`null`**, ne `undefined`: Payload hodnotu
  přepíše, jen když hook vrátí něco jiného než `undefined`
  (`fields/hooks/beforeDuplicate/promise.js`), takže s `undefined` slug
  originálu zůstane, hook ho vezme za ručně zadaný a insert spadne na
  unikátním indexu. S `null` je `originalDoc.slug` prázdný (a `originalDoc`
  je bez `id`) a hook vygeneruje `…-2`. Stejně se duplikuje `ahl.matchId`
  (taky `unique`): kopie je ruční zápas bez vazby na AHL. Ověřeno
  `payload.duplicate` nad lokální DB.
- Synchronizace VČHL `slug` neposílá (`buildPatch` prochází jen klíče
  z `desired`), takže ho při `create` doplní hook a diff ho nikdy nehlásí
  jako změnu.
- Pole nemá `notSyncedFromAhl`: adresa patří webu, ne AHL.

## `(vypis)` a `loading.tsx`

Výpis je v route group `(vypis)` kvůli sekci „`loading.tsx` nesmí být nad
routou, která redirectuje": `loading.tsx` ve `zapasy/` by stál i nad
detailem a `notFound()` by po začátku streamingu vracelo HTTP 200. Group
URL nemění. Nový soubor, který má platit pro **oba** (např. `error.tsx`),
patří do `zapasy/`; to, co patří jen výpisu, do `(vypis)`.

## Vazba zápas ↔ reportáž

Dva směry a oba jsou legitimní: `matches.report` (ruční, jediný u archivu
2023/24) a `posts.match` (zapisuje synchronizace a koncept reportáže).
Rozhoduje se **při čtení**, ne zápisem do dokumentu — `resolveReport` /
`pickReport`:

1. `matches.report`, jen když je publikovaný;
2. jinak nejnovější **publikovaný** článek s `match` = id zápasu
   (řazeno `publishedAt`);
3. jinak nic.

Koncept se nikdy neodkáže (karta by vedla na 404). `resolveReport` je
sdílený s kartou zápasu (`reportHref`), aby výpis a detail neodkazovaly
jinam. Zpětný odkaz z reportáže na detail zápasu dělá `fetchMatchSlugForPost`:
`post.match` má přednost, archiv bez něj se dohledá dotazem na zápas
s `report = post.id`.

## Bloky detailu

- **Průběh zápasu** (`MatchTimeline`, `buildTimeline` v
  `matchDetailView.ts`) — jedna časová osa po třetinách místo dřívějších
  bloků Branky + Tresty (rozhodnutí uživatele 14. 10. 2026, předlohou je
  Livesport). **Jména jen u HC Čestice**: naše góly (tmavý puk bez
  podkladu, stav, střelec, PP/OS/SN, asistence) a naše tresty (minuty
  v malém žlutém poli, od 5 min v červeném — token `--color-penalty`
  v `globals.css`, `danger`). Gól soupeře je jen tlumený řádek se stavem
  a názvem soupeře, kvůli průběhu skóre; jména střelce a asistentů typ
  `MatchTimelineEvent` vůbec nenese, takže nejdou ani do cache. Trest
  soupeře je stejně tlumený (minuty v šedém poli `bg-paper`, název soupeře,
  druh a důvod), bez hráče (7. 12. 2026). Počet TM v hlavičce panelu,
  souhrn, widget `matchPenalties` i JSON-LD počítají jen naše tresty;
  trest bez `side` (uložený dřív) se bere jako náš.
  - Rozhodující nájezd je v CMS `strength: 'SN'` a patří do úseku
    „Nájezdy", ne do 3. třetiny (viz Zvláštnosti HTML na ahl.cz).
  - Skóre úseku: třetiny 1–3 z `thirds` (synchronizace ukládá jen tři),
    když chybí, a u prodloužení vždy, se spočítá z branek úseku. Nájezdy
    skóre nemají.
  - Řazení je stabilní podle času, při shodném čase branka před trestem.
- **Souhrn** (`MatchSummary`, `buildMatchSummary` v
  `features/matches/view/matchSummary.ts`) — pravý sloupec vedle osy, pod případnou
  reportáží: kanadské body (G / A / B), počet gólů v PP / OS a tresty po
  hráčích. Rozhodnutí uživatele 15. 10. 2026: osa přes celou šířku 1320 px
  měla stav po gólu daleko od jména, takže zůstává ve sloupci
  `1.5fr | 1fr` a vedle ní stojí souhrn. Počítá se z osy **při vykreslení**,
  ne v cache (klíč `match-detail` se neměnil). Rozhodující nájezd (`SN`) se
  do bodů nepočítá. Samotná reportáž bez osy (archiv) je vodorovná karta
  přes celou šířku (`MatchReportCard wide`).
- **Statistika se na detailu nezobrazuje** (rozhodnutí uživatele
  14. 10. 2026). Data (`stats.*Ours` / `*Opp`) se dál synchronizují
  a view-model je nese kvůli rozhodnutí o `missingProtocol`.
- **Sestava na detailu není** — rozhodnutí uživatele 14. 10. 2026.
  `lineup` je proto v `select` záměrně vynechaná (nejdelší pole, jinak by se
  serializovalo do cache).

- **Hlavička** má pět vzhledů a volí ho správce v adminu: **Nastavení
  webu → Vzhled hlavičky detailu zápasu** (`siteConfig.matchHeaderVariant`:
  `classic` = původní `MatchHeader`, `arena`, `editorial`, `split`, `app`;
  rozhodnutí uživatele 15. 10. 2026). Přepíná `MatchHeaderByVariant`
  (`landing/features/matches/header-variants/index.tsx`), katalog všech vedle sebe
  je `/vzory/hlavicka-zapasu` (noindex). Zrušený zápas má vždy `classic`
  (`CanceledHeader`); varianty ho umět nemusí (typ `VariantMatch`, katalog
  ho nezobrazuje). Sdílené drobnosti variant (`MetaItem`, `OutcomeBadge`,
  `SideBadge`, `StatusBadge`) jsou v `header-variants/shared.tsx`, znak týmu
  `TeamCrest` v `components/`. Uložení nastavení invaliduje tag `site-config`, který
  detail čte (i přes `SubpageShell`), takže se změna projeví hned i na
  prerenderovaných detailech. Varianty A a D dopočítávají sloupce P a SN
  ze skóre (ukládají se jen tři třetiny) a zkratky týmů (`POL`, `ČES`)
  odvozují z názvu — dva soupeři mohou vyjít stejně. Sloupec přidává
  migrace `20261015_085423_match_header_variant` (aditivní, default
  `classic`), **před buildem**.

- **Typografie detailu** jede na **standardní škále Tailwindu**, ne na
  vlastních px tokenech (rozhodnutí uživatele 15. 10. 2026 — tokeny
  15/17/13 px se k sobě nehodily a desktop působil přerostle): nadpis
  panelu `text-xl md:text-2xl`, hlavní text (jména, hodnoty, perex)
  `text-sm md:text-base`, vedlejší text (časy, asistence, popisky)
  `text-xs`, týmy v hlavičce `text-base md:text-xl lg:text-2xl`. Tabulka
  rolí je v komentáři `MatchPanel`; nový blok detailu ji má dodržet.
  `Eyebrow` a `Badge` mají vlastní velikosti. Varianty hlavičky A–D mají
  vlastní typografii a tahle škála se jich netýká.

Blok bez dat se nevykreslí. Odehraný zápas bez branek, trestů i statistiky
ukáže pod hlavičkou poznámku „Podrobný zápis z utkání není k dispozici"
a případnou kartu reportáže a odkaz na galerii (`match.gallery`, `depth: 2`
a `populate.galleries`); naplánovaný zápas má hlavičku s odpočtem, a pokud
mu reportáž ani galerie nepatří, nic dalšího. Odehraný zápas **bez skóre**
nemá tabuli, takže `h1` s titulkem je viditelný (jinak je u tabule jen
`sr-only`); `matchDescription` ho nenazve „se hraje".

Události osy se před seskupením stabilně řadí podle času (nájezd `SN` na
konec) — ručně zadané neseřazené branky by jinak daly dvě skupiny téhož
názvu a duplicitní React `key`. Změna tvaru view-modelu znamená novou verzi
klíče `unstable_cache` (teď `['match-detail', 'v5']`; v4: třetiny a skóre
úseku osy jsou `{ home, away }`, ne řetězec „3:1“; v5: tresty na ose nesou
`ours`), jinak by stará entry stránku shodila.

## Výsledek zápasu a výpisy na `/zapasy`

`Outcome` má čtyři hodnoty: `win`, `draw`, `otLoss`, `loss`. **`otLoss`**
je prohra po prodloužení nebo nájezdech (`matchOutcome` v
`matchFormat.ts`): v tabulce VČHL za ni je bod, proto má „půlený" štítek
— varianta `split` v `Badge` (cihlová | světle zelená), ve formě čtvereček
půlený úhlopříčkou s písmenem P. Mapa štítků je jedna,
`landing/features/matches/components/outcome.ts`, sdílí ji `ResultsList` i `MatchHeader`.
Výhra po prodloužení zůstává `win` (suffix `pp`/`sn` u skóre ji odliší).

Řádky výpisu mají **znaky týmů a čitelné datum** (rozhodnutí uživatele
15. 10. 2026): `MatchRowTitle` kreslí `TeamCrest` u každého týmu, `MatchWhen`
den v týdnu + datum `md:text-lg` + čas. Logo soupeře se načítá v
`withOpponentLogos` (`features/matches/data/matches.ts`) jedním dotazem na `media` pro celou
stránku — výpisy jedou na `depth: 1` (`depth: 2` by rozbalil i sezónu,
reportáž a sestavu). V `select` musí být `filename`: `url` je virtuální pole
z něj složené, bez něj vyjde prázdné. Fetchery bez loga (`depth: 1`)
dostanou `null` a řádek ukáže monogram.

Odehrané zápasy (`ResultsList`) i rozlosování (`FixturesRail` →
`FixtureList`) jsou **jedna karta s řádky oddělenými linkou**
(`rounded-tile border-line-soft`), se stejnými sloupci, takže lícují.
Stejný rádius a rámeček má forma i tabulka (`StandingsPanel`) — dřív
každý blok jel na jiném (`rounded-row`, `rounded-card`). Tmavé panely
(nejbližší zápas, hlavička detailu) zůstávají `rounded-section`.

### Zalamování dlouhých názvů (15. 10. 2026)

Názvy týmů („SK Divočáci Žamberk", „HC Aloha Lanškroun") a údaje pod nimi
se na 320 px dřív trhaly uprostřed. Platí proto tyhle sdílené díly a nový
výpis zápasu by je měl použít místo vlastního řetězce:

| díl | co řeší |
|---|---|
| `features/matches/components/TeamPair.tsx` | „domácí × hosté": tým je nedělitelný celek, láme se za „×"; `stack` dá na mobilu každý tým na vlastní řádek. `splitMatchTitle` rozdělí titulek zápasu |
| `features/matches/components/MatchMeta.tsx` | ztišený řádek údajů oddělených „·" — láme se mezi údaji, tečka nikdy nevisí na kraji řádku |
| `landing/ui/DotEyebrow.tsx` | popisek s lime tečkou (nejbližší zápas, hlavička detailu, hero reportáže) |
| `features/matches/components/MatchRow.tsx` | společná karta, mřížka, datum a titulek řádků `ResultsList` i `FixtureList` |

Fáze soutěže z AHL („VČHL 2.ročník - ZČ") se pro web formátuje jen
v `matchFormat.ts`: `formatCompetition()` → „VČHL 2. ročník · Základní
část", `phaseLabel()` rozepisuje zkratky (ZČ, ČF, SF, F, O 3.). Změna
formátu popisků mění obsah cache výpisu, proto šly klíče `season-*`
o verzi nahoru, i když se tvar dat nezměnil.

`MatchScoreboard` je mřížka `1fr | skóre | 1fr`, takže skóre stojí
uprostřed bez ohledu na délku jmen; na mobilu je nahoře logo | skóre |
logo a jména pod logy. Je sdílený s hero reportáže.

## Metadata a JSON-LD

`generateMetadata` bere OG obrázek z fotky reportáže (`getMediaUrl`
s `updatedAt`, absolutní URL) a kartu `summary_large_image`; bez fotky je
to čtvercové logo klubu a `summary`. Slug z URL se dekóduje přes
`readSlug`: neplatné kódování (`/zapasy/%25zz`) je `notFound()`, ne 500.

JSON-LD se serializuje přes `serializeJsonLd` (`src/lib/jsonLd.ts`),
který nahrazuje `<` za `\u003c` — jména střelců a soupeřů jsou scrapovaná
z ahl.cz a `JSON.stringify` samo `</script>` neescapuje (viz
`node_modules/next/dist/docs/01-app/02-guides/json-ld.md`). Každé nové
`<script type="application/ld+json">` v repu musí jít přes něj.

### Struktura strukturovaných dat

Tvar JSON-LD skládají **čisté funkce bez I/O**, komponenty jen předají data
a serializují přes `serializeJsonLd`: `lib/schemaOrg` (entity klubu `#team`,
`#org`, `#arena`, `#website`, `toWebPage`, `toImageGallery`),
`matches/view/matchSchema` (`toMatchJsonLd` detail, `toMatchesJsonLd` výpis,
`resolveVenue`), `posts/view/articleSchema` (`toNewsArticle`). Konstanty
(adresa, IČO, `geo`, jména) jsou v `lib/club`.

- Entita je v dokumentu definovaná **jednou**, ostatní výskyty jsou
  `{ '@id': … }`. Plná definice klubu je jen na home; zápasy a články na
  `#team` jen odkazují (Google odkaz mimo dokument neověří, proto je
  `author` bez osoby plný uzel s `name` a `location` události na detailu
  uvnitř události).
- Data událostí jdou přes `toPragueIso` (lokální offset), `endDate` je
  začátek + `MATCH_DURATION_MINUTES`. `eventStatus` zůstává `EventScheduled`
  i u odehraného zápasu (`EventCompleted` ve schema.org není).
- Nový blok nebo typ stránky se přidá do `scripts/jsonld-samples.ts`;
  `bun run check:jsonld` (a unit test `json-ld-check`) kontroluje povinná
  pole Event / Article / Breadcrumb. S `--url=` projde vyrenderované stránky.
  Není to náhrada Rich Results Testu.
- Rozpis tréninků v JSON-LD **není** (volný text z CMS; `Event` bez
  `startDate` hlásí chybu), hráči a sponzoři se nevypisují jmenovitě.

## Cache a revalidace

`fetchMatchDetail` je `unstable_cache` s tagy `matches-list` **i**
`posts-list` (zápas, soupeř, hráči → první; publikovaná reportáž → druhý)
a `revalidate: 3600` jako záchranná síť. Platí tři pravidla z „Cache
a renderovací režimy": tag i `revalidate`, `{ expire: 0 }` u redakčního
obsahu a žádné `new Date()` uvnitř cache (naplánovaný zápas řeší odpočet
na klientu (`useCountdown`): `Countdown` po uplynutí času buly místo nul ukáže „Zápas právě
probíhá nebo čeká na výsledek", server vždy kreslí „--" (přes CSS `content` v `CountdownText`, takže není
v extrahovaném textu SSR HTML), bez hydration mismatch; platí i v hero a ve widgetu Nejbližší zápas). Tag se propaguje do prerenderované stránky, takže
`revalidatePath` na detail není potřeba.

Cesty, kterými se tagy expirují:

| změna | cesta |
|---|---|
| zápas v adminu | hook `revalidateLanding` (`hooks/revalidateLanding.ts`) → plán `LANDING_REVALIDATION` s tagy `LANDING_CACHE_TAGS` (`matches-list`) |
| zápas ze synchronizace | `/internal/revalidate` → `applyRevalidation` (`hooks/createRevalidateHooks.ts`) s týmž plánem `LANDING_REVALIDATION` |
| soupeř (název, logo, slug) | `Opponents` hooks `afterChange` / `afterDelete` → `revalidateLanding` / `revalidateLandingDelete` (`matches-list`); synchronizace zakládá soupeře s `disableRevalidate` a revaliduje jednou na konci běhu |
| reportáž (publikace, odpublikování, smazání) | `revalidatePost` / `revalidateDelete` → `posts-list` |

Nový zápas vzniklý po buildu nemá prerenderovanou stránku; `dynamicParams`
je výchozí `true`, takže se vyrenderuje při první návštěvě a dál drží ISR.

## Sitemapa

`/matches-sitemap.xml` obsahuje `/zapasy/<slug>` zápasů se slugem, i
naplánovaných a zrušených — detail mají všechny. Výjimka: zápas bez času
výkopu (`00:00` v Europe/Prague, placeholder) se vynechává
(`isUntimedMatch`, `lib/sitemapEntries.ts`). Všechny sitemapy kolekcí
navíc vynechávají cesty z kolekce `redirects` (jeden dotaz na sitemapu;
tag `redirects` invaliduje i je). `lastmod` je `updatedAt`, jen u článků a
galerií, kde je `updatedAt` od `createdAt` vzdálený méně než den (čas importu),
se bere `publishedAt` resp. `date` a bez nich se `lastmod` vynechá
(`resolveLastmod`). Cache jako u `gallery-sitemap.xml`: tag `matches-sitemap`
+ `revalidate: 86400`. Tag invaliduje `'max'` (crawlerský feed):

- `hooks/revalidateMatchFeeds.ts` na `afterChange` i `afterDelete` kolekce
  `matches` (respektuje `disableRevalidate`);
- `/internal/revalidate` — synchronizace zakládá zápasy s `disableRevalidate`,
  takže hook neběží a nové detaily by jinak v sitemapě chyběly rok.

Sitemapa je v `next-sitemap.config.cjs` jak v `exclude`, tak v
`additionalSitemaps` (jinak by se `sitemap.xml` index a `robots.txt`
o ní nedozvěděly). Přidávat další sitemapu znamená sáhnout na obě místa.

# Widgety zápasů v článku

Správce vkládá zápasy do těla článku (pole `posts.content`, editor
`fields/defaultLexical.ts`) nástrojem **Blok** a odkazuje na ně nástrojem
**Odkaz** / **Relace** — `matches` je v `enabledCollections` obou
(`LinkFeature`, `RelationshipFeature`). Bloky jsou JSON v poli, takže
**nevzniká migrace** (`generate:types` přidá jen rozhraní bloků).

| blok (slug) | co ukazuje | data |
|---|---|---|
| `matchCard` | velká karta zápasu (loga, skóre, odkazy) | `fetchMatchCard` |
| `matchScoreboard` | tmavá tabule se skóre a třetinami; jen odehraný zápas | `fetchMatchDetail` |
| `matchScorers` | naše branky: čas, střelec, asistence, PP/OS/SN | `fetchMatchDetail` |
| `matchPenalties` | naše tresty a součet minut | `fetchMatchDetail` |
| `matchTimeline` | celý Průběh zápasu | `fetchMatchDetail` |
| `matchSummary` | kanadské body, góly PP/OS, tresty po hráčích | `fetchMatchDetail` |
| `matchLineup` | soupiska (č., jméno, G, A, B, TM; brankáři zvlášť) | `fetchMatchLineup` |
| `matchForm` | forma posledních 5 zápasů sezóny (prázdná = aktuální) | `fetchSeasonForm` |
| `nextMatchWidget`, `standingsWidget`, `matchesPicker`, `matchesWidget` | stejné widgety jako v layoutu stránek | jejich fetchery |

- **Kde žijí.** Konfig a komponenta bloku v `landing/blocks/<Název>/`
  (zápasové bloky sdílejí pole `matchField` z `blocks/shared.ts`), prezentace
  v `features/matches/components/`, čisté mapování v `features/matches/view/`
  (`matchScorers`, `matchLineup`, `matchLink`). Render v serverovém
  konvertoru `components/RichText/Server.tsx` (obal `EmbeddedSection`),
  **ne** v klientském `RichText/index.tsx`. Nové bloky nejsou v registru
  `landingBlocks` (layout stránek), jen v editoru rich textu.
- **Jeden dotaz na zápas.** Bloky mají relaci `match` (id); `fetchMatchDetailByRef`
  převede id na slug (`fetchMatchSlugById`, tagovaná cache) a čte
  `fetchMatchDetail` — stejnou cache entry jako `/zapasy/[slug]`, takže víc
  bloků téhož zápasu nedělá dotaz navíc. Zápas bez slugu nebo smazaný = blok
  `null`.
- **Soupiska má vlastní fetcher.** `lineup` je z `fetchMatchDetail` záměrně
  vynechaná (viz Detail zápasu); `fetchMatchLineup` (klíč `match-lineup`) čte
  jen to pole, takže se cache detailu nezvětšuje. Jména jsou text, bez odkazu
  na profil hráče.
- **Cache.** Všechny nové fetchery jsou `cachedQuery` s tagem `matches-list`
  a `revalidate` (`fetchMatchCard` i s `posts-list`, přibyl mu tag). Článek je
  SSG + ISR 600 s a tag zdědí, takže uložení zápasu ho obnoví hned. Starší
  widgety bez tagu (`nextMatchWidget`, `standingsWidget`, `matchesPicker`,
  `matchesWidget`, `matchForm` přes `fetchSeason`) se v článku obnoví nejpozději
  za 600 s.
- **Pravidla.** Blok vrací `null`, když zápas nebo data chybí. Widget v textu
  má nadpis `h3` (`MatchPanel titleAs`), podnadpisy `h4`; `id` nadpisu je
  z `useId`, protože stránka může mít víc widgetů. Blok neimportuje jiný blok
  — sdílí se přes `features/matches`. `nextMatchWidget` nese `Countdown`
  (klientský modul), ostatní zápasové bloky jsou čistě serverové; JS článku
  jsme po přidání bloků neměřili.
- **Odkaz na zápas** v textu: `internalDocToHref` (`RichText/index.tsx`) skládá
  `/zapasy/{slug}`, zápas bez slugu vede na `/zapasy`. Relace `matches`
  (`RelationshipConverter`) vykreslí řádek `MatchLinkRow` s titulkem, datem
  a skóre z `fetchMatchCard`; titulek skládá `matchLinkTitle`, ne
  `displayTitle`.
- **Vynecháno:** `playerCard` a `postFeature` (nejsou o zápasech; velké
  fotokarty do úzkého sloupce článku nepatří).

## Datum v popisku zápasu v adminu

Soupeř se v sezóně opakuje, takže výběr zápasu (`posts.match`, relace
v blocích) musí ukazovat datum. `matches.displayTitle` zůstává uložený beze
změny („HC Čestice x HC Zdar", viz Známé mezery — žádná migrace dat); datum
přidává jen `afterRead` hook pole (`matchDisplayTitleAfterRead` v
`hooks/matchDisplayTitle.ts`): „15. 3. 2026 · HC Čestice x HC Zdar",
Europe/Prague.

- Picker relace dotazuje **jen** pole `useAsTitle` (`select: { displayTitle: true }`),
  dokument v hooku proto `date` nemá — hook ho dočte jedním dotazem
  (`findByID` se `select: { date: true }`, jen v adminu). Idempotentní.
- Hledání v pickeru jde po uložené hodnotě, takže funguje **podle soupeře,
  ne podle data** (datum je jen v popisku).
- Web `displayTitle` nečte (titulek skládá `matchTitle`), takže se na
  frontendu nic nemění; v seznamu zápasů v adminu je datum navíc i ve sloupci
  `date` (zůstal kvůli řazení).

# Nasazení (Coolify + GitHub Actions)

Produkce běží na Hetzner serveru s Coolify 4.1.2 jako Docker kontejner
z hotového image v GHCR. Coolify **nestaví** — jen stahuje a spouští.

| co | kde |
|---|---|
| build | `.github/workflows/deploy.yml` (GitHub Actions) |
| image | `ghcr.io/kopeclu2/hccestice:latest` + tag commitu |
| aplikace | Coolify projekt `hccestice`, app `gjd9nnwmyiavo9nvh5r7wob3` |
| databáze | Coolify Postgres 17, bez veřejného portu |
| média | volume `gjd9nnwmyiavo9nvh5r7wob3-media` → `/app/public/media` |

## Proč se nestaví na serveru

Server má 3,7 GB RAM a **nulový swap**. `next build` prerenderuje ~380
stránek, takže by ho zabil OOM killer (v Coolify se to projeví jako
`exit code 137`). Build proto běží na runneru.

Prerender ale potřebuje **živý Postgres** — a ten schválně není vystavený
do internetu. Runner se na něj dostane **SSH tunelem**: workflow si přes SSH
zjistí IP kontejneru (mění se po každém redeployi databáze) a otevře
`-L 5432:<ip>:5432`. `docker build --network host` pak vidí `127.0.0.1:5432`.
Proto tam **není buildx s docker-container driverem** — ten host network
neumí.

Klíč pro Actions je na serveru svázaný vynuceným příkazem
(`/usr/local/bin/gh-deploy-cmd`) a povoluje jen `pgip` a `deploy`;
`authorized_keys` k němu má `restrict,port-forwarding,permitopen="*:5432"`.
Kompromitovaný runner tedy nedostane shell. Deploy se spouští taky přes SSH,
ne přes Coolify API — to na serveru poslouchá na portu 8000 **bez TLS**.

## Healthcheck musí mířit na 127.0.0.1, ne na localhost

Coolify generuje test `wget http://localhost:3000/health`. Next standalone
poslouchá na `0.0.0.0:3000`, tedy **jen IPv4**, ale `localhost` se
v kontejneru rozsypává na `::1` → `Connection refused`, deset pokusů,
`New container is unhealthy` a Coolify kontejner zahodí. Aplikace přitom
v logu tvrdí `✓ Ready`, takže to vypadá na chybu healthchecku, ne sítě.
Řeší to `health_check_host` = `127.0.0.1` na aplikaci.

Endpoint `/health` (`src/app/health/route.ts`) **nesahá do databáze**
záměrně — viz komentář v souboru.

## Migrace

V produkci je `push` vypnutý, takže schéma mění jen migrace, a **musí jít
před buildem** — prerender jinak spadne na `parserOpenTable` (prázdné
schéma). Pouští se z lokálu tunelem:

```
PG_CONTAINER=<uuid databáze> ./scripts/db-tunnel.sh   # drží tunel na :5433
DATABASE_URL=postgres://…@127.0.0.1:5433/postgres bun run migrate
```

Runner image je standalone, takže `payload migrate` v něm **nejde spustit** —
nemá `node_modules` ani `src`. Tunel to řeší bez druhého image.

Migrace `20261016_041722_remove_template_leftovers` je **výjimka z pravidla
„migrace před buildem“ — pouští se až PO nasazení nového image.** Starý běžící
build čte `pages` přes Payload `find` bez `select`, takže Drizzle vybírá
sloupce `hero_*` a joinuje `pages_hero_links`; po dropu by každá stránka
starého buildu padala. Nový kód hero sloupce nepotřebuje, takže běží na obou
schématech (před i po migraci) a pořadí „nový image → migrace“ nemá výpadek.
Prerender na runneru prochází také bez migrace, protože novému kódu
dropnuté sloupce nechybí. Postup: deploy → ověřit, že nový kontejner běží →
`bun run migrate` přes tunel.

Je **destruktivní** (jedna z mála): dropne globaly `header`, `footer`
a `sidebar` (tabulky `header*`, `footer*`, `sidebar*` včetně
`sidebar_blocks_*` a jejich enumů), hero kolekce `pages`
(`pages_hero_links`, `_pages_v_version_hero_links`, sloupce `hero_*` na
`pages` a `version_hero_*` na `_pages_v`) a sloupce `pages_id` / `posts_id`
na `pages_rels` a `_pages_v_rels` (patřily jen odkazům v hero, v datech byly
NULL). **Před spuštěním zálohovat tabulky `sidebar*`**: `down` vrací jen
schéma, ne data, a obsah 5 RawHtml widgetů Sidebaru by měl po `up` jen
záloha databáze (originál je v seed datech `scripts/seed/data/codes.json`).
Ověřeno `up` → `down` → `up` na čisté databázi a `up` na kopii reálných dat
(počty `pages`, `posts`, `matches` beze změny).

**Lokální vývoj** jede na `push`: po merge Payload při startu `next dev`
zahlásí ztrátu dat (drop `header` / `footer` / `sidebar` / hero) a zeptá se na
potvrzení. Je to očekávané, potvrdit.

Čerstvá databáze, na které proběhnou **všechny** migrace od nuly, se liší od
schématu v `push` módu u bloku News (`pages_blocks_landing_news` a verze:
`count` default 3 místo 5, navíc `fallback_photo_id`, `highlight_tag`,
`highlight_title`). Starší migrace tedy nesedí na dnešní config; produkci se
to netýká (schéma má z dumpu a migrace jen dorovnává), ale pro novou
databázi z migrací je to dluh.

## Co je zapečené v buildu

`NEXT_PUBLIC_*` jdou do klientského bundlu, takže změna
`NEXT_PUBLIC_SERVER_URL` (např. přechod z Coolify `sslip.io` domény na
klubovou) **vyžaduje nový build**, ne jen přepnutí env v Coolify.

## Přenos obsahu z lokálu do produkce

Databáze i média se přenášejí ručně; žádný synchronizační mechanismus tu
není. Ověřený postup (1:1 přenos z 21. 8. 2026):

```
# 1) databáze
pg_dump "$LOCAL" --clean --if-exists --no-owner --no-privileges -Fc -f dump
PG_CONTAINER=<uuid db> ./scripts/db-tunnel.sh
pg_restore --no-owner --no-privileges --dbname "$PROD_TUNEL" dump

# 2) média (COPYFILE_DISABLE kvůli pasti níž)
COPYFILE_DISABLE=1 tar -C public/media -cf - . \
  | ssh <server> "tar -C /var/lib/docker/volumes/<app-uuid>-media/_data -xf -"
ssh <server> "chown -R 1001:1001 /var/lib/docker/volumes/<app-uuid>-media/_data"

# 3) přestavba — bez ní zůstanou prerenderované stránky prázdné
gh workflow run deploy.yml --ref main
```

Tři věci, na kterých se to láme:

- **`payload_migrations` se musí dorovnat.** Lokální databáze jede na `push`
  a má v té tabulce jediný řádek `dev`. Po restore proto produkce tvrdí, že
  neproběhla žádná migrace, a příští `payload migrate` by je spustil na
  existující schéma. Řádky se dopisují ručně (`batch` 1) — viz sekce Migrace.
- **macOS `tar` přibalí AppleDouble.** Bez `COPYFILE_DISABLE=1` vznikne ke
  každému souboru `._název` s rozšířenými atributy, takže se na Linuxu
  rozbalí **dvojnásobek** souborů (+7 MB). Úklid:
  `find … -name '._*' -delete`.
- **Vlastník volume musí být `1001:1001`** (uživatel `nextjs` z Dockerfile),
  jinak Payload do `public/media` nezapíše nové uploady.

Kontrola, že přenos je 1:1 — počet souborů i součet bajtů musí sedět:

```
find public/media -type f | wc -l
find public/media -type f -exec stat -f %z {} + | awk '{s+=$1} END {print s}'
```

Uživatelé adminu přišli s dumpem, takže **přihlašovací údaje do produkce jsou
tytéž jako lokálně**.

# Zabezpečení: přístup a API

Všichni přihlášení uživatelé jsou si rovni (žádné role) — `users` zůstává
`authenticated`. Co stojí za zmínku:

- **Veřejné REST a GraphQL mají stropy** (`plugins/limitPublicQueries.ts`):
  anonymní čtení má `limit` ≤ 100 (`0` a `pagination: false` se berou jako 100)
  a `depth` ≤ 2. Local API a přihlášení se neomezují. Plugin musí být v
  `plugins` za všemi, které přidávají kolekce, a před `auditor()`.
  `maxDepth` v configu je 2 — fetcher s hlubším `depth` ho musí zvednout.
- **`csrf`** v `payload.config.ts` pouští cookie přihlášení jen z
  `NEXT_PUBLIC_SERVER_URL` (lokálně i `localhost:3000`). Request bez `Origin`
  rozhoduje podle `Sec-Fetch-Site`, proto `proxy.ts` posílá do
  `/internal/maintenance` `sec-fetch-site: same-origin`. `serverURL` se
  nenastavuje. Do adminu se tedy chodí jen z domény v `NEXT_PUBLIC_SERVER_URL`.
- **Tajemství se porovnávají v konstantním čase** (`lib/bearer`: `safeEqual`,
  `hasBearerSecret`) — `CRON_SECRET`, `PREVIEW_SECRET`, `jobs.access.run`.
  Cílová cesta `/next/preview` projde přes `lib/previewPath` (open redirect).
- **`getClientIp`** bere poslední záznam `x-forwarded-for`, záloha `x-real-ip`.
  Traefik (Coolify) klientské hlavičky zahazuje a IP nastaví sám. Doména je
  od 27. 11. 2026 za proxy Cloudflare, takže Traefik vidí jen jejich uzel:
  když přímý peer patří Cloudflare (`lib/cloudflareIps`), použije se
  `cf-connecting-ip`. Z jiné adresy se hlavička ignoruje, takže ji nepodvrhne
  ten, kdo se připojí přímo na IP serveru. Rozsahy Cloudflare jsou ve zdroji
  natvrdo (https://www.cloudflare.com/ips-v4, `/ips-v6`; staženo 27. 11. 2026) —
  změní-li je, přepsat seznam.
- **Přihlášení**: `collections/Users/hooks/guardAuthOperations.ts` — rate limit
  login (10 / 10 min / IP) a forgot-password (3 / 15 min / IP), odpověď 429;
  heslo min. 12 znaků při `create` / `update` / `resetPassword`. Hlídá se jen
  REST/GraphQL, Local API (seed, e2e helper) ne.
- **Koncepty**: fetchery `pages` a `posts` čtou koncepty jen pro ověřenou
  session (`landing/data/draft.ts` → `fetchDraftUser`), ne podle samotné cookie
  draft módu. `headers()` se volá jen ve větvi draft módu.
- Plugin `payload-cms-navigation-plugin` si registruje vlastní nechráněné
  endpointy `/api/navigation*`; `navigationOverrides` je maže.
- `posts.populatedAuthors` nenese `email` ani `phone` (veřejné `GET /api/posts`);
  migrace `20261016_085646_drop_author_contacts` dropuje jen tyhle dva sloupce.
  Sloupce byly prázdné — hook je `afterRead` a hodnoty jen přikopíroval do
  odpovědi, takže se nic neztrácí (zdroj je `users`). Karta autora článku bez
  přiřazené osoby (`authorPerson`) ukazuje místo e-mailu admina klubový
  (`fetchSite().email`).
  **Migrace se pouští až PO nasazení nového image** (stejně jako
  `remove_template_leftovers`): starý build sloupce v definici pole má
  a Drizzle by je vybíral při každém čtení článku.

# Zabezpečení: vstupy, hlavičky, nasazení

Audit z 16. 10. 2026. Rozhodnutí uživatele: role se nezavádějí, surové HTML
se sanitizuje, repo zůstává veřejné (image v GHCR je od 26. 11. 2026
privátní, viz „CI a Docker“), server se jen zdokumentoval (checklist níž).

## Závislosti

Payload 3.88 měl kritické díry (RCE ve form-builderu na anonymně zapisovatelné
`form-submissions`, obejití access control), Next 16.3.0 SSRF/RCE v image
optimizeru. Minimum je **Payload 3.92.0** a **Next 16.4.3**
(`@sentry/nextjs` ≥ 10.76.2; 10.75.1 a starší měl kritický nález). Payload 3.90
přidal sloupec `users.reset_password_requested_at` — migrace
`20261016_084321_security_deps_upgrade`, **před buildem**; 3.92 schéma
nemění (`migrate:create` hlásí „No schema changes detected").
`bun audit` je od 25. 10. 2026 bez nálezů. Drží to i `overrides` v
`package.json` pro tranzitivní balíčky (`undici`, `qs`, `nodemailer`,
`fast-uri`, `esbuild`, `file-type`, `zod`, `happy-dom`,
`postcss-selector-parser`, `body-parser`, `vite`…): override se přepisuje
globálně, takže u balíčku s víc major řadami (`brace-expansion`: 1.x pro
`minimatch@3`, 5.x pro `minimatch@10`) nejde — tam se přegeneruje položka
v `bun.lock` (smazat řádek a `bun install`). Při zvedání verze projít
`bun audit`, `bun run build` (prerender přes lokální DB) a vytvořenou CSS
`prose` (typography plugin stojí na `postcss-selector-parser`).
`payload-cms-navigation-plugin` deklaruje `express`, `openai`, `fastmcp`… v
`dependencies`, jeho `dist` je ale neimportuje a standalone build je nebalí,
takže jejich verze (`zod` 3 → 4, `file-type`) přepisují overrides bez rizika.

## Surové HTML

`posts.legacyHtml` (import z eStránek) a blok RawHtml (pole `html`) jdou přes
`hooks/sanitizeHtml.ts` (DOMPurify + jsdom) **dvakrát**: `beforeChange` při
uložení a znovu při vykreslení (`ArticleBody`, `RawHtml/Component`). Druhé
kolo kryje data uložená před zavedením hooku i obejití hooku.

- Iframy jen z `src/lib/embedHosts.ts` — jediný seznam pro sanitizér, blok
  Externí obsah (validace i render) a `frame-src` v CSP. Nový host jen tam.
  Iframe dostane `sandbox` (`EMBED_SANDBOX`) bez `allow-top-navigation`.
- Inline `style` zůstává (legacy tabulky na něm stojí), zahazují se vlastnosti
  mimo allowlist (`position`, `top`, `transition`…). `class` a `id` pryč —
  `class="fixed inset-0"` by s Tailwindem překryl stránku.
- `scripts/seed/sanitize-html.ts` (`--dry-run` výchozí, `--apply`) přepíše
  uložená data přímým SQL, aby nevznikly nové verze ani změna `lastmod`.
  Spouštět **přes Node** (`node --env-file=.env node_modules/.bin/tsx …`):
  pod bunem jsdom nafoukne paměť přes 12 GB a zasekne se.

## Ostatní vstupy

| co | kde |
|---|---|
| přípona uploadu musí odpovídat detekovanému MIME (Payload bere příponu od klienta, `x.html` s hlavičkou MP3 by Next servíroval jako `text/html`) | `hooks/validateMediaUpload.ts`, `lib/mediaTypes.ts` |
| `/media/*` a `/api/media/file/*` mají CSP `sandbox`, PDF/Office `Content-Disposition: attachment` | `next.config.ts`, `Media.modifyResponseHeaders` |
| odkazy z adminu jen `http(s):`, `mailto:`, `tel:`, `/`, `#` | `lib/linkUrl.ts` (Lexical, SiteConfig, Sponsors, Seasons, bloky) |
| číslo strany výpisu ≤ 500 **před** cachovanou funkcí (jinak každá `?page=N` = nová entry v `fetch-cache`) | `parsePageParam` v `landing/lib/listUrl.ts` |
| neplatné `%`-kódování ve slugu → 404, ne 500 | `lib/decodeSlug.ts` |
| autoresponder jen na **jednu** platnou adresu (přes REST šlo `a@x, b@y`) | `parseSubmitterEmail` v `email/templates/formSubmission.ts` |
| fallback e-mailový adapter v produkci loguje jen předmět a počet adresátů | `email/adapter.ts` |
| Sentry bez `previewSecret`, tokenů, `/admin/reset/<token>`, `Cookie`/`Authorization` | `lib/sentryScrub.ts` ve všech třech `Sentry.init` |

Nevyřešené: surové `/%zz` (neplatné kódování už v cestě) vrací 500 dřív, než
dojde na routu — chyba je v Nextu nebo `proxy.ts`, neprověřeno.

## Hlavičky

- `Strict-Transport-Security: max-age=31536000`, bez `includeSubDomains`
  a `preload` (sslip.io subdomény nejsou naše).
- **Vynucená** CSP jen s direktivami, které nic nerozbijí: `frame-ancestors`,
  `object-src`, `base-uri`, `form-action`. Plná politika je
  `Content-Security-Policy-Report-Only` s `report-uri` na Sentry
  (`lib/csp.ts`). Nonce CSP **ne**: v Nextu vyžaduje dynamický render každé
  stránky, tedy konec SSG/ISR. Před přepnutím plné politiky na vynucenou
  projít hlášení v Sentry.
- `robots.txt` zakazuje `/api/` a `/next/`, ale povoluje `/api/media/file/`
  (og:image a JSON-LD obrázky).

## CI a Docker

- Akce pinované na SHA, `permissions: contents: read` na úrovni workflow.
- Host key serveru je ve workflow natvrdo (veřejný klíč, ověřený proti
  `/etc/ssh/ssh_host_ed25519_key.pub`) a `StrictHostKeyChecking yes`.
  **Výměna klíče na serveru = úprava `deploy.yml`.**
- `DATABASE_URL`, `PAYLOAD_SECRET`, `SENTRY_AUTH_TOKEN` jdou do buildu jako
  BuildKit secrets (`RUN --mount=type=secret,…,env=…`, frontend
  `dockerfile:1.10`), ne `ARG`/`ENV` — ty zůstávají v metadatech image.
  `NEXT_PUBLIC_*` jsou veřejné a zůstávají build args.
- **Image v GHCR je privátní** (`ghcr.io/kopeclu2/hccestice`). Push z Actions
  jde přes `GITHUB_TOKEN` s `packages: write`, workflow se kvůli tomu nemění.
  Server image stahuje po `docker login ghcr.io` tokenem jen s `read:packages`;
  token i postup drží správce mimo repo. Při jeho expiraci selže pull
  s `unauthorized` a nasazení se zastaví.
- Bun (`1.3.11`) a `node:24-alpine` (digest) jsou pinované; aktualizace ručně.
- Ze `scripts/seed/data/articles.json` jsou odstraněné soukromé e-maily
  a telefony. **Git historie je dál obsahuje** a repo je veřejné.

## Server

Nálezy na serveru (firewall, zálohy, domény, přístup buildu k DB) se do repa
**nepíšou** — repo je veřejné. Checklist drží správce mimo repo. Pro kód platí:
Traefik `X-Forwarded-For` od klienta nepřebírá (bez `forwardedHeaders`), takže
`getClientIp` dostává IP přímého peera. Ten je od 27. 11. 2026 uzel Cloudflare
a skutečnou IP návštěvníka nese `cf-connecting-ip` (viz „Zabezpečení: přístup
a API"). Kdyby se v Traefiku zapnulo `forwardedHeaders.trustedIPs`, je potřeba
`getClientIp` znovu promyslet.

## Cloudflare (DNS a proxy)

DNS zóna je u Cloudflare (nameservery `meg`/`odin`), registrátor zůstává WEDOS.
Webové záznamy (`@`, `www`) jsou proxied, **poštovní nikdy**: `mail`, `pop3`,
`smtp`, `webmail` a MX musí být DNS only, jinak SMTP přes proxy nejde (port 25).
Pošta `@hccestice.cz` běží u WebsiteMasteru (eStránky), ne na tomhle serveru.
SSL režim musí být **Full (strict)**; Flexible dá smyčku přesměrování, protože
Traefik přesměruje HTTP na HTTPS. `www` přesměrovává na apex aplikace
(`redirects.ts`, první pravidlo, 301), ne pravidlo v Cloudflare. Při importu
zóny Cloudflare přebírá staré záznamy včetně wildcardu `*` a zapíná jim proxy —
chybějící `mail` se tak projevil tím, že MX mířil na proxy.

# Hlavní navigace: karta `SiteNav`

Od 26. 11. 2026 je hlavní navigace **bílá karta v toku stránky** (`rounded-tile`
s logem, textovými odkazy a CTA), ne pilulky přes hero fotku. Vybrali jsme ji
z osmi variant; zbylé (a přepínač `/vzory/navigace`) jsme smazali.

| díl | role |
|---|---|
| `src/landing/layout/SiteNav.tsx` | `NavCardBar` (karta) a `SiteNav` (obal `<nav aria-label>` s mezerou pod kartou) |
| `ArticleNav` | podstránky: `SiteNav` nad obsahem |
| `blocks/HeroModern/Component.tsx` | homepage: `SiteNav` nad fotkou hero (nenese už žádnou navigaci přes fotku) |
| `StickyNav` | po scrollu (480 px) tatáž karta, fixní nahoře, `<nav aria-label="… po scrollu">` |

- Aktivní odkaz a `context` (home/subpage) se berou z `usePathname()`, aby šla
  karta použít v root layoutu bez dynamických API.
- Do `nav:` (1280 px) je navigací burger (`NavMobile`).
- `NavPills` a `blocks/Hero/Nav.tsx` zůstaly jen pro starší blok Hero
  (varianta 1); `HeroModern` je nepoužívá.
- Hero fotka nemá v `HeroModern` pod fotkou proužek zápasů ani perex; příští
  zápas nese sekce Zápasy (`FixturesRail`).
