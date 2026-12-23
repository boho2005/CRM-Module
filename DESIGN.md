# Valleysoft Portal — Design System (CRM mockups)

> Single source of truth for every CRM mockup screen. Extracted on 2026-12-02 from the
> UAT portal `https://one-uat.valleysoft-eg.com` (build `main-TV24P5O6.js`,
> `styles-HVJFMR73.css`).
>
> **Extraction method:** (1) token values and class lists read from the portal's production
> CSS and compiled Angular component templates; (2) **verified against the live, logged-in
> portal in Chrome** with computed styles (`getComputedStyle`) on the Accounts list,
> Opportunities list, the New-opportunity drawer form and the user menu. Where the two
> differed, the **computed (live) value wins** and is what this file records.
> Screenshots: `/reference/01…04-*.jpg`.

---

## 1. Identity

| Item | Value |
|---|---|
| Company name | **Valleysoft** (logo `alt="Valleysoft"`) |
| Browser title | `Portal` |
| Internal product/prefix | "vone" (Valleysoft One): component prefix `vone-*` |
| Module name in portal | **CRM** (cluster label & short label both "CRM") |
| Logo | `assets/logo.png`: 2508×646 PNG, **white wordmark on transparent**, designed for the dark navy chrome. Rendered at `height: 28px` (h-7), auto width |
| Favicon | `assets/favicon.ico` (15 KB) |
| Auth | Keycloak SSO (login is never shown inside the portal UI) |
| Languages | EN / عربي toggle in user menu (RTL supported). Mockups: **EN, LTR only** |

## 2. Tech stack detected

| Layer | Detected |
|---|---|
| Framework | Angular (standalone components, signals), built with esbuild + Beasties |
| CSS | **Tailwind CSS v4** utilities + custom `--vs-*` brand tokens |
| Component kit | **Flowbite** (data-dropdown-toggle, data-collapse-toggle, data-drawer) wrapped as in-house `vone-*` components |
| Icons | **Lucide** (`lucide-angular`), stroke width 2, sizes 13–18px |
| Charts | In-house SVG components (`vone-trend-chart`, `vone-donut-chart`, `vone-bar-list`, `vone-meter-list`, `vone-stat-card`); ApexCharts CSS also present |
| Font | **Inter Variable** (self-hosted woff2), fallback Noto Sans Arabic → system-ui |

Mockup rule: replicate with plain CSS + **inline Lucide SVG paths** (24×24 viewBox, `stroke="currentColor"`, `stroke-width="2"`, round caps/joins, `fill="none"`).

## 3. Color tokens

### 3.1 Brand scales (`--vs-*`)

| Token | Hex | | Token | Hex |
|---|---|---|---|---|
| navy-50 | `#eef3fb` | | blue-50 | `#eff6ff` |
| navy-100 | `#d6e1f3` | | blue-100 | `#dbeafe` |
| navy-200 | `#adc2e6` | | blue-200 | `#bfdbfe` |
| navy-300 | `#7b9bd2` | | blue-300 | `#93c5fd` |
| navy-400 | `#4a72b8` | | blue-400 | `#60a5fa` |
| navy-500 | `#2a5197` | | blue-500 | `#3b82f6` |
| navy-600 | `#173a78` | | **blue-600 (primary)** | **`#2563eb`** |
| navy-700 | `#0c2a5c` | | blue-700 | `#1d4ed8` |
| navy-800 | `#06214f` | | blue-800 | `#1e40af` |
| **navy-900 (chrome)** | **`#001944`** | | blue-900 | `#1e3a8a` |
| navy-950 | `#000d26` | | blue-950 | `#172554` |

Gray = **Slate**: 50 `#f8fafc` · 100 `#f1f5f9` · 200 `#e2e8f0` · 300 `#cbd5e1` · 400 `#94a3b8` · 500 `#64748b` · 600 `#475569` · 700 `#334155` · 800 `#1e293b` · 900 `#0f172a` · 950 `#020617`

Cyan accents: 300 `#67e8f9` · 400 `#22d3ee` · 500 `#06b6d4`

### 3.2 Semantic tokens (light theme: what mockups use)

| Role | Token | Value |
|---|---|---|
| Primary | `--primary-600` | `#2563eb` (hover `#1d4ed8`, focus ring `#93c5fd`) |
| Primary soft bg | `--primary-50` | `#eff6ff` (active nav / icon tiles) |
| Primary soft text | `--primary-700` | `#1d4ed8` |
| Page background | `--color-bg` | `#f8fafc` |
| Surface (cards, header strip) | `--color-surface` / `-raised` | `#ffffff` |
| Hover surface | `--color-surface-hover` | `#f1f5f9` |
| Border | `--color-border` | `#e2e8f0` |
| Text | `--color-fg` | `#0f172a` |
| Muted text | `--color-muted` | `#64748b` |
| Link | primary-600 `#2563eb`, `font-weight 500`, underline on hover |
| Success / strong | `--vs-success` | `#16a34a` / `#15803d` |
| Warning / strong | `--vs-warning` | `#d97706` / `#b45309` |
| Danger / strong | `--vs-danger` | `#dc2626` / `#b91c1c` |
| Info | `--vs-info` | `#2563eb` |
| Focus ring | `--vs-focus-ring` | `0 0 0 3px rgb(59 130 246 / .45)` |

Soft status fills are the status color at **10%** (`bg-success/10` etc.), with the *strong* shade as text.

### 3.3 Chrome (header + rails): always dark

The header, cluster rail and side nav sit on `--vs-chrome` **`#001944`** and are scoped
`.dark`, so inside chrome: text `#ededed`, muted `#a3a3a3`, border `#262626`,
hover `#1c1c1c`; active item = `primary-500 @ 15%` bg + `#93c5fd` text.
Brand chrome tokens: `--vs-chrome-fg #ffffff`, `--vs-chrome-muted #a9b9d8`,
`--vs-chrome-border rgb(173 194 230 / .16)`.

> Mockup decision: on navy, the neutral-dark `#1c1c1c`/`#262626` look muddy, so the mockup uses
> the **brand chrome tokens** (`--vs-chrome-border`, `--vs-chrome-muted`, hover = white 6%).

### 3.4 Chart palette

| Token | Hex | Use |
|---|---|---|
| `--chart-1` | `#2a78d6` | series 1 / default bar / sparkline |
| `--chart-2` | `#eb6834` | series 2 |
| `--chart-3` | `#1baf7a` | series 3 |
| `--chart-4` | `#eda100` | series 4 |
| `--chart-grid` | `#e2e8f0` | grid lines |
| "Other" | `--color-muted` | folded slices |

*Extension (new, mockup):* `--chart-5 #7b9bd2` (navy-300), `--chart-6 #06b6d4` (cyan-500) for 6-segment donuts.

## 4. Typography

Font: `"Inter Variable", "Inter", "Noto Sans Arabic", ui-sans-serif, system-ui, "Segoe UI", Roboto, Arial, sans-serif`. Numbers in tables/charts use `tabular-nums`.

The portal **overrides Tailwind's type scale** (measured live): `text-xs = .825rem = 13.2px`,
`text-sm = .925rem = 14.8px`, `text-base = 1.125rem = 18px`, `text-2xl = 24px`. Form controls
use a fixed 14px.

| Use | Size / line-height | Weight | Extra |
|---|---|---|---|
| Page title (h1) / drawer title | 18px / 27px | 600 | `letter-spacing: -0.025em` |
| Breadcrumb | 14.8px / 21px | 500 | parent muted, current fg |
| Page description | 13.2px / 17.6px | 400 | muted |
| Widget/card title | 14.8px / 21px | 600 | |
| Body / table cells / buttons (md) / form labels | 14.8px / 21px | 400 (buttons & labels 500) | |
| Inputs, selects, textarea, search field | 14px / 20px | 400 | |
| Side-nav item | 13px / 19.5px | 500 | |
| Table header | 11px / 15.7px | 600 | UPPERCASE, `letter-spacing: .025em`, muted |
| KPI value | 24px / 32px | 600 | tracking-tight |
| Meta / badges / small buttons | 13.2px / 17.6px | 500 | |
| Cluster rail label | 9px / 9px | 500 | |
| Tiny counts | 10px | 600 | |

## 5. Spacing, radius, shadow, motion

- **Spacing**: Tailwind 4px scale (2, 4, 6, 8, 10, 12, 16, 20, 24, 32px).
- **Radius** (measured live; the portal overrides Tailwind's radius scale):
  `xs/sm 1px` · **`md/lg 4px`** (buttons, icon buttons, nav items, rail items, toolbar search, pagination buttons) ·
  **`8px`** (form inputs, selects, textarea, pagination select) · **`12px`** (cards, tables, popovers, dropdowns) ·
  **`16px`** (content panel top-left corner) · `full` (badges, avatars, bars).
  The `--vs-radius-*` brand tokens (6/10/16/24) exist but are not what components render.
- **Shadows**: xs `0 1px 2px 0 rgb(0 0 0 / .05)` (cards), sm `0 1px 2px rgb(15 23 42 / .06)`, md `0 4px 16px -4px rgb(15 23 42 / .12)`, lg (dropdowns) `0 24px 48px -16px rgb(0 25 68 / .28)`, glow `0 10px 30px -8px rgb(37 99 235 / .6)`.
- **Motion**: `--vs-duration .18s`, `--vs-ease cubic-bezier(.2,.7,.2,1)`; color transitions only.

## 6. Layout shell

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ HEADER 44px  navy #001944 · logo(28px) │ org switcher (240px) │ date … │ 📥 │ 👤 │
├────┬───────────────┬─────────────────────────────────────────────────────────┤
│RAIL│ SIDE NAV 240px│ ╭ CONTENT PANEL (bg #f8fafc, top-left radius 16px) ─────╮│
│56px│ navy          │ │ PAGE HEADER: white strip, border-bottom, px 24 py 8   ││
│    │               │ │ PAGE BODY: padding 20px, scrolls                       ││
└────┴───────────────┴─────────────────────────────────────────────────────────┘
```

- **Whole app** = navy chrome `#001944`, full viewport height (`100dvh`). The light content panel is "inset" with a 1px chrome border on top/left and `border-top-left-radius: 16px`.
- **Header** (`h-11` = 44px, bottom border chrome-border):
  1. Brand: `padding 0 12px 0 16px`, logo height 28px (≈109px wide).
  2. Divider slot (border-left, 240px wide). Holds the org switcher only when the user has >1 organization; **empty in the live portal** (single org).
  3. Header content: `padding 0 16px`, date/time `2026-12-02 11:27 AM` 14.8px, color `#a3a3a3`.
  4. Actions (right, `gap 8px, padding 0 12px`): Inbox icon button 32×32 radius 4, icon `#a3a3a3` (red count badge when unread: 16px min, 10px/600 white on `#dc2626`); user button `padding 4px 8px 4px 4px`, radius 4 = avatar 28px (**primary-500 @20% bg, `#93c5fd` initials**, 13.2px/500) + name 14.8px/500 `#ededed` + chevron-down 14px.
  - User dropdown (dark, inherits chrome scope): 256px, bg `#0a0a0a`, border `#262626`, radius 12, shadow-lg; header name + email; "Language" with segmented EN | عربي (active = primary-600 pill); My profile / My settings / My account ↗ / Applications ↗ / Inbox; red "Log out".
  - **UAT only**: a 34px amber environment banner (`#ffd230` bg, `#733e0a` text, 13.2px) sits above the header. Not part of the product shell; omitted from mockups.
- **Cluster rail** (56px, `padding 8px 6px`, items gap 2px): each item 44×48, radius 4, icon 18px above 9px label. Active: primary-500 @15% bg, `#93c5fd` text, 3×24px indicator bar on the left edge. Inactive: `#a3a3a3` → hover bg + fg.
  Clusters (order, labels as shown): **Self** `sparkles` · **HR** `users` · **CRM** `handshake` · **Projects** `folder-kanban` · **Service** `ticket` · **Transport** `car` · **Wasla** `message-square` · **Platform** `settings` · **Docs** `book-open`.
- **Side nav** (240px, `padding 12px 10px`, item gap 2px):
  - Leaf item: 220×32, `padding 6px 10px`, radius 4, 13px/500 `#ededed`, 17px icon (`#a3a3a3`) + label; hover = white-ish overlay; **active** = primary-500 @15% bg + `#93c5fd` text. Optional count pill: 10px/500.
  - Note: the live portal does not highlight the active item when the URL carries `?sort=…` (exact-match routing). Mockups always show the active state.
  - **Group** (collapsible): button same as leaf + `chevron-right` 14px that rotates 90° when open; children list indented `padding-left 20px` with a 1px left border; child links `padding 4px 10px`, 13px/400, muted → active primary.
  - Below 1024px the side nav becomes an off-canvas drawer (hamburger in header).
  - Existing CRM items: **Accounts** (`building`, `/crm/accounts`), **Opportunities** (`handshake`, `/crm/opportunities`).
- **Page container**: page-header strip + body `padding 20px` (16px <1024, 12px <640).
- **Page header** (87px tall with breadcrumb): white, border-bottom, `padding 8px 24px`; breadcrumb "CRM › Accounts" (14.8px/500, chevron 12px muted); h1 18px/600; description 13.2px muted ("Customers and partners you do business with."); actions slot on the right (`gap 8px`). In list pages the primary action (e.g. "+ New account") sits in the **table toolbar**, not the page header.

## 7. Components

### Buttons (`vone-button`)
Base: inline-flex, `gap 8px`, 500 weight, **radius 4px**, color transition, disabled = 50% opacity + no pointer events; focus = 4px ring.
Live examples: "+ New account" = primary **sm** (34px tall, 13.2px, `8px 12px`, leading `plus` 16px); "Filters"/"Trash" = secondary 36px tall, `0 12px`, 14.8px; drawer "Cancel"/"Save" = md (≈42px, `10px 20px`).

| Variant | Rest | Hover | Focus ring |
|---|---|---|---|
| primary | white on `#2563eb` | `#1d4ed8` | `#93c5fd` |
| secondary | fg on white, 1px border `#e2e8f0` | bg `#f1f5f9` | `#f1f5f9` |
| ghost | fg on transparent | bg `#f1f5f9` | `#f1f5f9` |
| destructive | white on `#dc2626` | `#b91c1c` | `#fca5a5` |
| link | primary text, no padding | underline | none |

Sizes: sm `8px 12px / 13.2px`, md `10px 20px / 14.8px`, lg `12px 20px / 18px`. Loading shows a 16px spinner.

### Icon button (`vone-icon-button`)
Square, radius 4: sm 28px, md 36px, lg 44px. Table row actions are 32px ghost (`eye`, `pencil`, `trash-2`, 16px, muted). Variants: ghost (default: muted → hover bg + fg), secondary (bordered), primary, destructive (danger text, hover danger/10). Toolbar icon buttons in tables: 36px, bordered, white, muted icon 16px.

### Inputs
- **Form field** (measured): label 14.8px/500 fg, 4–6px above control; required mark `*` in danger `#dc2626`. Control **36px tall**, radius **8px**, 1px border `#e2e8f0`, bg **`#f8fafc`**, `padding 0 12px`, 14px fg; placeholder muted; focus: primary-500 border + ring. Textarea `padding 8px 12px`, ~98px tall. Disabled/readonly (e.g. Currency "EGP"): muted text. Lookups use the searchable select (leading `search` icon, placeholder "Search…"); enums use a native select with "— None —"; dates use native `type=date`.
- Forms are 2-column grids (`gap 16px` horizontally, ~14px vertically) inside a **right drawer** (see Overlays).
- Compact select (pagination "Rows per page"): 68×36, radius 8, white, `padding 0 32px 0 10px`.
- **Search box** (table toolbar): 36px tall, 384px max, **radius 4**, white, border, leading `search` icon 16px muted, placeholder "Search accounts…", clear `x` button 24px; focus-within: primary-500 border + 1px outline.
- Searchable select: leading search icon, listbox popover radius 8, shadow-lg, options `8px 16px` 14px, active option hover bg.
- Checkbox: 16px, border, primary-600 check, focus ring primary/40. Date: native `type=date`, same input style.

### Tabs (`vone-tabs`)
Underline tabs; host has bottom border. Tab: `padding 16px`, 14px/500, 2px bottom border, gap 6px with 16px icon. Active: primary-600 border + text. Inactive: transparent border, muted; hover border `#e2e8f0` + fg.
*Mockup compact variant (new)*: inside widgets, padding `8px 12px`.

### Badges (`vone-badge`)
Pill, `padding 2px 10px`, 12px/500, gap 4px.

| Variant | Background | Text |
|---|---|---|
| neutral | `#f1f5f9` | `#1e293b` |
| primary | `#dbeafe` | `#1e40af` |
| success | `#16a34a` @10% | `#15803d` |
| warning | `#d97706` @10% | `#b45309` |
| danger | `#dc2626` @10% | `#b91c1c` |

### CRM stage & status badges (defined once; reuse everywhere)
The portal's Opportunities list already maps stages to badge variants:
`Lead (renamed New in the mockups) → neutral · Qualified → primary · Proposal → primary · Negotiation → warning · Won → success · Lost → danger`.

**Decision (approved 2026-12-02): mockups use the portal's stage names and badge mapping.** Changed 2026-12-21: the first stage is **New**, not the portal's "Lead", because users confused it with the Leads records.

| Stage | Badge variant | Chart/bar fill token | Fill |
|---|---|---|---|
| New | neutral | `--stage-new` | `#94a3b8` (slate-400) |
| Qualified | primary | `--stage-qualified` | `#60a5fa` (blue-400) |
| Proposal | primary | `--stage-proposal` | `#2563eb` (blue-600) |
| Negotiation | warning | `--stage-negotiation` | `#d97706` |
| Won | success | `--stage-won` | `#16a34a` |
| Lost | danger | `--stage-lost` | `#dc2626` |

(The fill tokens are new: used for pipeline bars where a stage needs a solid colour.)

Activity status: Overdue → danger · Today → warning · Planned/Upcoming → primary · Done → success.
Lead status: New → neutral · Qualified → primary · Converted → success · Disqualified → danger.

### Avatar (`vone-avatar`)
Circle, initials (first + last), bg `#dbeafe`, text `#1e40af`, 500 weight. Sizes: sm 28px/12px, md 36px/14px, lg 48px/16px, xl 80px/20px.

### Table (`vone-table`)
- Card: radius 12, 1px border, white, shadow-xs; flex column.
- Toolbar (57px): `padding 10px 12px`, border-bottom. Left: search box + "Filters" secondary button (`list-filter`). Right: "2 results" (13.2px muted), 36px bordered icon buttons Refresh (`refresh-cw`), Density (`rows-3`), Columns (`columns-3`), then "Trash" secondary (`trash-2`) and the primary sm "+ New …" button.
- Header row (41px): sticky, white; `th` `padding 10px 12px`, 11px/600 uppercase tracking-wide muted, border-bottom. Sortable header shows `chevrons-up-down` 12px muted (unsorted) / `arrow-up` / `arrow-down` in primary (sorted column label turns fg). "ACTIONS" header right-aligned.
- Body cells: 14.8px fg; padding **`8px 12px` (compact density, the default)**; rows ~56px with a 2-line name cell (link + 13.2px muted sub-line, e.g. domain), otherwise ~40px; row hover `#f1f5f9` @60%; selected row primary-50. Rows separated by 1px `#e2e8f0` borders; **no zebra striping**. Empty value = "—" muted. Codes render in monospace 13px/500.
- Primary link column: primary-600 500 weight, underline on hover. Secondary text: 12px muted.
- Row actions: trailing actions column with ghost icon buttons.
- Loading: 2px indeterminate bar (primary/20 track) + skeleton rows.
- Pagination footer (53px): border-top, `padding 8px 12px`; left: "Showing **1–2** of **2**" (14.8px, numbers 500 fg tabular), "Rows per page" select (68×36, value 20); right: 32px page buttons radius 4, current = primary-600 bg, white 600; chevrons muted.

### Cards / widgets (`vone-widget`)
Radius 12, border, white, shadow-xs. Header `padding 16px 20px 12px`: title 14px/600, subtitle 12px muted, optional actions (28px icon buttons). Body `padding 0 20px 20px`.

### KPI / stat card (`vone-stat-card`)
Radius 12, border, white, shadow-xs, `padding 16px`, column gap 12px.
Row 1: 32px icon tile (radius 8, primary-50 bg, primary-600 icon 16px) + label 14px muted.
Row 2: value 24px/600 tracking-tight (+ optional unit 16px/500 muted) and an optional sparkline (96×36, `--chart-1` 2px line, 10% area fill).
Row 3: delta 12px: `trending-up` / `trending-down` 13px icon + "12%" (500) + muted label ("vs last month"). Good = success-strong `#15803d`, bad = danger-strong `#b91c1c`, zero = muted. (`upIsGood` flips it.)

### Charts
- **Bar list** (`vone-bar-list`): rows gap 12px; label 14px fg (+ "· hint" 12px muted) left, value 14px/500 tabular right; bar track 8px, full radius, `#f1f5f9`; fill `--chart-1` (or item color), right end rounded.
- **Meter list** (`vone-meter-list`): like bar list with "value / max unit"; thresholds tone the bar: primary, success, warning, danger (fill = color, track = color @15%). Used for target achievement and probability.
- **Donut** (`vone-donut-chart`): SVG 144px, r=52, stroke 14, 2px gaps between slices, track = surface-hover, slices start at 12 o'clock; centre value 20px/600 + label 11px muted; legend list right (≥ md container): dot 10px, label, value 500 tabular, share % 12px muted (44px wide); hover dims others to 35%. More than 4 segments fold into "Other" in the portal; mockup shows up to 6 using the extended palette.
- **Trend chart** (`vone-trend-chart`): legend row 12px muted with 12×2px swatches; grid lines `--chart-grid` 1px; axis labels 10px muted tabular; tooltip white, border, radius 8, shadow-lg, 12px.
- **Grouped bar chart** (new, mockup): same grid/axis/legend rules as trend chart; bars radius 3px top, series colors chart-1 / chart-3.
- **Funnel / stage bars** (new, mockup): horizontal bar list per stage, stage-coloured fill, count + EGP value at right.

### Activity feed (`vone-activity-feed`)
32px round tone icons (15px Lucide) joined by a 1px vertical connector; title 14px/500, time 12px muted right, description 12px muted (2 lines max). Tones: neutral (hover bg / muted), primary, success, warning, danger (10% bg + strong text).

### Empty / error states
Empty: 96px circle hover-bg with icon, title 24px/700, description 14px muted max 448px, `padding 80px 24px`. Error: 48px circle danger/10, title 14px/500.

### Overlays
- Dropdown: white, border, radius 8, shadow-lg, items `8px 16px` 14px, hover surface-hover.
- Modal/confirm: max 448px, radius 12, border, shadow-xl, backdrop `slate-950 @50%`; body `padding 20px`; danger icon tile 36px circle; footer buttons right, gap 8px (secondary + primary/destructive).
- **Drawer** (used for create/edit forms, measured): right side, full height, **576px wide**, white, no radius, backdrop slate-950 @50% + 1px blur; header `16px 20px` with title 18px/600 + close `x` (32px ghost), border-bottom; scrollable body `16px 20px`; footer border-top `12px 20px`, buttons right: secondary "Cancel" + primary "Save" (disabled at 50% until valid).
- Toast: bottom, max 384px, white, border, radius 8, shadow-lg, `12px 16px`, 14px.
- Tooltip: same as chart tooltip (white, border, radius 8, 12px). Native `title` used on icon buttons.

## 7b. CRM additions (new components, built from portal tokens)
Classes live in `css/components.css` / `css/layout.css`; reuse them on every page.

| Component | Class | Spec |
|---|---|---|
| Header global search | `.header-search` | Dark field in the header content slot: 360×32, radius 4, bg white @6%, border chrome-input-border, 14px, placeholder chrome-muted, leading search icon; focus border primary-500 |
| Header "+ New" | `.btn.btn--primary.btn--sm` + `.dropdown` | Quick create, dark dropdown menu (New Lead / New Opportunity) |
| Activities bell | `.header-icon-btn` + `__count` | Same as portal inbox button, red count badge |
| Dark dropdown | `.dropdown__menu` | bg `#0a0a0a`, border `#262626`, radius 12, items `8px 16px`, hover `#1c1c1c` (portal user menu) |
| Side-nav group | `.side-nav__group-btn` + `.side-nav__children` | Portal group pattern: icon + label + rotating chevron; children indented with 1px chrome border, 13px/400 muted, active = primary/15 + `#93c5fd` |
| Filter select (page header) | `.filter-field` + `.select--toolbar` | 13.2px muted label + white 36px select, radius 8 |
| KPI card | `.stat` | Portal stat card; label may wrap to 2 lines (cards are ~170–185px wide at 1440); currency shown in the label "(EGP)" so the 24px value fits; optional `.stat__unit`; danger variant for overdue (`.stat__icon--danger`, `.stat__value--danger`) |
| Stage pipeline bars | `.stage-bars` | Per stage: dot + name (112px) · 20px bar radius 4 in `--stage-*` colour with count inside (white 13.2px/600) · value (14.8px/500) + count line (13.2px muted). Bar length = value |
| Column chart | `.column-chart` (inline SVG) | Grid `--chart-grid`, axis labels 10px muted, bars radius 3, 22px wide, 4px gap within group; Won = chart-1, Expected = chart-3; legend in card header |
| Donut | `.donut` in `.donut-host` | Portal donut; stacks (chart above legend) below 448px container width, side-by-side above |
| Activity list | `.activity-list` / `.activity` | Row `10px 20px`, border-bottom: 32px round type tile · summary 14.8px/500 + related line 13.2px muted (opportunity as link) · due date (overdue = danger 500, today = warning-strong) · View (`eye`) |
| Activity type tiles | `.activity__icon--call/meeting/email/todo` | Call = primary (`phone`), Meeting = green chart-3 tint (`calendar`), Email = orange chart-2 tint (`mail`), To-Do = amber chart-4 tint (`square-check`) |
| Tabs in a card | `.tabs.tabs--compact.tabs--inset` | Portal underline tabs with `10px 12px` padding and a count pill (`.count-pill`, danger variant for Overdue) |
| Probability / target meter | `.meter` (+ `--success/--warning/--danger`) | Portal meter: 8px, full radius, fill colour + 15% track. Probability: ≥70% success, 40–69% primary, <40% warning. Target: ≥100% success, 75–99% primary, 50–74% warning, <50% danger |
| Rank | `.rank` | 28px circle: #1 amber tint, #2 slate, #3 orange tint, others hover-bg |
| Card footer | `.card__footer` | Border-top, `10px 20px`, 13.2px muted summary + "View all →" link |

Dashboard (`index.html`): the page holds only the layout; `js/dashboard.js` calculates **every figure** from the sample records in `js/dashboard-data.js`, which add up to the reports (December 2026).

- **Filters** in a strip under the page header, always visible: **Period** (month, quarter, year), **Show** (My records, My team, All teams, one team), **Salesperson** and **Industry** (comboboxes). Salesperson offers the people of the chosen Show; in "My records" it offers everybody and widens Show to All teams. "Clear filters" returns to This Month + My records. The choices are in the address, so Back from a record restores them.
- The label is **Probability (Win Odds)** on the opportunity form, view and list, the pipeline and the dashboard (the reports still say Probability / weighted).
- **Default** is My records (the user is a salesperson); team leaders should start on My team, managers on All teams.
- Open pipeline figures are as of today; Period applies to won, lost, win rate, targets and leads. Target of a period = yearly target / 12 x months. Targets are not set per industry, so they are hidden while an industry is chosen.
- **6 KPI cards** (6 columns from 1440px, 3 below), **Pipeline by Stage** (open stages only) and **Won vs. Target** (last 6 months; 12 for This Year). Every figure, bar and legend row opens the list of its records; Overdue Activities opens the activities tab.
- **One tabbed card:** Won / Lost & Lead Sources (default), Needs Attention (closing date passed, or no next activity), My Activities ("Activities" for other scopes; View icon only), Top Opportunities, Salesperson Leaderboard (one salesperson: their whole team, own row highlighted).
- `opportunities.html` and `activities.html` also load the data file, so a record outside their first page of rows can be opened from the dashboard.

## 7c. List page pattern (configuration & record lists)
Every list page = page header (breadcrumb `CRM › Configuration › X`, title, one-line description) +
optional `.note` (blue info strip) + `.card.table-card`:
- `.table-toolbar`: `.toolbar-search` ("Search X…"), Filters (secondary), then right-aligned count, Refresh / Density / Columns icon buttons, Trash (secondary) and `+ New x` (primary sm, lower-case noun as in the portal).
- `.table`: first column is the record name (link opens the full-screen view), sortable headers show `chevrons-up-down`, the sorted one an arrow; archived rows are muted with an "Archived" neutral badge; trailing Actions column = View (`eye`), Edit (`pencil`), Delete (`trash-2`) 32px ghost buttons.
- `.pagination`: "Showing 1–N of N", Rows per page select, page buttons.
- **Drawer** (`[data-record-drawer]`, 576px): title "New x" / "Edit x"; 2-column `.form-grid`; required fields marked `*`; help text under fields; footer Cancel + Save. Save shows a toast "X saved."
- **Record view (all Configuration and Sales list pages):** the name link and the View (`eye`) button both open the record **read-only in the full content panel**, not in the drawer. Page header: breadcrumb `CRM › Configuration › X (link to list) › Name`, record name as title, **Edit** and **Delete** on the right. Body: `.detail-layout` = Details card (2/3, 2-column `.detail-grid`, uppercase muted labels) + Audit card (1/3, Created / Updated). Address `#view/<id>`, so the browser Back button returns to the list. Edit opens the usual drawer on top; Save refreshes the view and the row. A page opts in by containing `[data-record-view]`. Accounts have the **tabs** Details and **Opportunities**: all opportunities of the account, open and closed, newest created first (name as link, stage, expected revenue, salesperson, created). Leads and opportunities have **tabs** in the main card: **Details** (always opens first) and **Activities** (read-only, with the number of open activities). On opportunities it has the columns Activity, **Stage when created** (the stage the opportunity had when the activity was added; it never changes afterwards) and Status. Opportunities (list and pipeline) also have **History**: a read-only log, newest first, of the creation and every change of stage (won, lost with its reason, reopened), with date, time and "by" the user who made the change (not the salesperson of the opportunity).
- **Configuration screens are for data entry, not reporting:** lists and views show entered fields only. Calculated performance figures (pipeline, won, achievement) belong in Reporting. Applied to all six Configuration pages.
- **Reorderable lists** (`<tbody data-sortable>`): drag a row by its handle, or focus the handle and press ↑ ↓. The sequence number follows the position; typing a sequence in the form moves the row.
- **Edit mode only (Leads and Opportunities; decided 2026-12-21):** adding, editing, completing or removing activities, Convert, Disqualify, Mark won and Mark lost are available only in the Edit drawer. The list, the full-screen view and the New form never offer them; Next activity in the list is display-only.
- **Delete** opens the confirm modal ("“Name” will be moved to Trash.") with a destructive Delete button, then a toast.
- Rows carry their values in `data-record='{…}'`; `js/layout.js` fills the drawer from it.
- Form controls: text `.input`, lookups `.input-icon` (search icon), enums `.select` in `.select-wrap`, money `.input-affix` with "EGP" prefix, durations "in … days", booleans `.check` with help line, small enums `.segmented`, colours `.swatches`, multi-select `.chips-input` with avatar chips.
- Columns are chosen so the table fits a 1280px screen without horizontal scroll; secondary facts go into a `.cell-sub` second line rather than a new column.

## 7d. Configuration data model (simplified from Odoo CRM)
| Screen | Fields kept | Odoo features left out (flexibility / advanced) |
|---|---|---|
| Sales Teams (`crm.team`) | Name*, Team leader, Members, Yearly target + currency (EGP default, USD, EUR, SAR, AED), Active | Email alias, company, leads/pipeline toggles, assignment rules & domains, dashboard settings, colour |
| Salespersons (`res.users` in a team) | Employee* (portal user), Email (read-only from HR), Sales team*, Role (Salesperson / Team leader), Yearly target + currency, Active | Multi-team membership, assignment quotas & domains, access-rights groups |
| Pipeline Stages (`crm.stage`) | Name*, Sequence (drag to reorder), Stage type (Open / Won / Lost), Fold in pipeline, Requirements | Per-team stages, automated probability. *Lost* is kept as a stage to match the portal's existing enum (Odoo archives lost deals instead). |
| Activity Types (`mail.activity.type`) | Name*, Category (Call, Meeting, Email, To-Do, Upload document; sets the icon), Default summary, Default due (in N days), Active | Custom icons, decoration colours, chaining/suggested next activities, default user, "after previous deadline" delay mode, model restrictions, default note |
| Tags (`crm.tag`) | Name*, Colour (8 portal colours) | 12-index Odoo colour palette |
| Loss Reasons (`crm.lost.reason`) | Reason*, Active | — |

## 7e. Sales screens (simplified from Odoo CRM)
| Screen | Pattern | Key elements |
|---|---|---|
| My Pipeline (`pipeline.html`) | Kanban | Toolbar (search, "My pipeline / team / all" select, Filters, Kanban/List switch, + New opportunity), summary line (open count, pipeline, weighted, won this month, overdue), one column per stage with count, EGP sum and stage-colour bar; Won and Lost columns folded (48px, click to expand); quick "+" per open stage; cards show name, customer, revenue, tags, priority stars, next activity and owner avatar; drag a card to change stage (dropping on Lost asks for a loss reason first; Cancel leaves the card where it was). Card title opens the full-screen opportunity view; clicking the activity opens the activity editor (edit, done / to do, delete), or schedules one when there is none. This is the one exception to the Edit-mode-only rule. Search, scope (mine / team / all) and **Filters** work: panel with Salesperson, Industry, then Account comboboxes (type to search, pick one; Salesperson offers the people of the chosen scope, or everybody in My pipeline, where a choice widens the scope to All teams; industry comes from the account, and choosing it narrows the Account list), Next activity, Priority, Type, Source, Tags, Expected closing; choices in a group widen, groups narrow; active filters show as removable chips; column and summary totals follow the visible cards |
| Opportunities (`opportunities.html`) | List | Filter tabs Open / Won / Lost / All; columns Opportunity (+customer, stars), Stage badge, Revenue (+probability), Closing, Owner avatar, Next activity |
| Leads (`leads.html`) | List | Filter tabs Active / Converted / Disqualified / All; columns Lead (+company, stars), Contact (+email), Source, Owner, Next activity, Status (+created); row actions View, Edit, Delete only |
| Accounts (`accounts.html`) | List | Keeps the live portal columns (Name + domains, Code, Status) and Parent account, and adds Industry and Owner. No calculated figures |
| My Activities (`activities.html`) | List | Filter tabs All / Overdue / Today / Upcoming; columns Activity (type tile + summary), Related to (opportunity or lead + customer), Due (date + "3 days overdue" / "Today, 10:00 AM" / "in 2 days"), Status; row actions View, Edit, Delete |

**Activities on records** (like Odoo's activity list on a lead/opportunity):
- An activity has exactly two states: **To do** and **Done**. Overdue / Today / Upcoming are not states; they are how a To-do activity is labelled from its due date (before today / today / later). Done activities can be moved back to To do ("Mark to do", ↺). Use these words consistently on every screen.
- One shared **activity editor** modal (`[data-activity-modal]`): Related to (read-only), Activity type*, Due date*, Summary, Assigned to, Note, Status (To do / Done segmented); Delete when editing.
- Opened from: the calendar-plus row action (new), the **next-activity** indicator on list rows and pipeline cards (edits the next open activity, or schedules one when there is none), and the record drawer.
- Lead and opportunity drawers have tabs **Details | Activities (n open)**. The Activities tab lists all activities (open first by due date, then done, struck through) with ✓ mark done / ↺ mark not done, edit and remove, plus **Add activity**. Hidden when creating a new record.
- **My Activities** has a Status column, View / Edit / Delete row actions (an activity is completed or reopened with Status in Edit mode; no Mark done in the list), and filter tabs **To do / Overdue / Today / Upcoming / Done / All** whose counts update live. Its drawer also has the To do / Done status.
- Changes update the record's next-activity indicator immediately.

Flows (modals, `.modal__panel--form`): **Mark lost** (loss reason required + note), **Convert lead** (opportunity name, create new or link existing account, salesperson, stage, revenue), **Disqualify lead** (reason). **Mark won** is a one-click action in the opportunity drawer footer (left side, edit mode only).

New components: `.kanban*`, `.kanban-card*`, `.stars` (display) / `.star-input` (3-star priority input), `.next-act--overdue/today/planned/none`, `.row-btn` (Convert) / `.row-btn--done`, `.card-tabs` (filter tabs at the top of a table card, with count pills), `.view-switch`, `.btn--success-outline` / `.btn--danger-outline`, `.table--wrap` (lets long names wrap so tables fit 1280px).

Data model (fields kept):
- **Opportunity**: name*, customer account*, contact person, stage, type (New business / Upsell / Renewal), expected revenue (EGP), currency (EGP default), probability %, expected closing, priority (0–3 stars), email, phone, salesperson, sales team (from salesperson), source, tags, description, loss reason (set by Mark lost). Won and Lost are set only by Mark won / Mark lost; choosing an open stage reopens the opportunity. Left out: exchange rates / currency conversion, recurring revenue/plans, parent opportunity, campaign/medium (UTM), lead scoring, automatic probability, multi-company, quotation/sales-order links.
- **Lead**: title*, source, priority, company name, contact name, email, phone, salesperson, sales team, notes; status New / Contacted / Converted / Disqualified. Left out: lead mining/enrichment, duplicate merge wizard, address & website fields, job position, language, UTM fields.
- **Account**: name*, code, industry, domains, parent account, city, phone, account manager, notes, active. Left out: contacts tab, tax ID, payment terms, pricelists, bank accounts, full address.
- **Activity**: type*, due date*, summary, related to* (opportunity or lead), assigned to, note. Left out: chained/suggested next activity, "done with feedback", calendar sync, recurring activities.

## 7f. Reports (simplified from Odoo's graph / pivot views)
Every report uses one pattern instead of Odoo's free-form pivot: page header (breadcrumb `CRM › Reporting › X`, **Export** secondary button) → `.report-filters` bar (Period, Team, Salesperson, report-specific **Group by**) → 4 KPI cards (`.dash-row--kpi4`) → one or two chart cards (`.report-two`) → a detail table card with a **totals row** (`tfoot`, semibold on a light band) and a link to the related list or configuration screen. Measures and groupings are fixed per report; custom measures, pivot drag-and-drop and saved favourites are left out.

| Report | KPIs | Charts | Table |
|---|---|---|---|
| Pipeline Analysis | Open opps, pipeline, weighted, avg. age | Stage funnel; value by team stacked by stage | Team × stage (value + count) |
| Sales Forecast | Won, weighted closing this month, forecast, target | Pipeline vs weighted by closing month + dashed target line | By closing month (vs target); December by team |
| Leads Analysis | New, converted, disqualified, time to convert | New vs converted (6 months); status donut | By salesperson with conversion rate |
| Activities Analysis | Total, done, to do, overdue | By type (done / to do stacked bars); completion by salesperson | By salesperson: done, to do, overdue, completion |
| Won / Lost Analysis | Win rate, won, lost, sales cycle | Won vs lost per month; win rate per month | By team: won, lost, win rate, avg. deal |
| Loss Reasons Analysis | Lost count, lost value, top reason, lost late | Reasons (value); stage when lost | Reason × team (+ value, share) |
| Sales Team Performance | Won vs target, pipeline, win rate, best team | Won vs target per team; pipeline share donut | Team: leader, pipeline, won, target, achievement, win rate |
| Salesperson Performance | Top performer, achievement, win rate, below 50% | Achievement bar per person | Person: pipeline, won, target meter, win rate, activities |
| Lead Source Analysis | Leads, best / worst converting, top revenue source | Leads by source donut; won revenue by source | Source: leads, converted, rate, won, revenue, revenue per lead |

New components: `.report-filters`, `.dash-row--kpi4`, `.report-two`, `.stack-list` / `.stack-bar` (segmented horizontal bars), column-chart `.target-line` (dashed) and `.legend__swatch--line`, `.table tfoot` totals. Sample figures reconcile with the dashboard (128 open / EGP 14.75M, 23 won / EGP 3.18M, 45 lost / EGP 5.94M, 186 leads) and with team/salesperson targets (total EGP 5.6M per month).

## 8. Icon set (Lucide), names used by the portal
`layout-dashboard, building, building-2, handshake, users, user, contact, inbox, search, x, list-filter, refresh-cw, columns-3, chevron-down, chevron-right, chevron-left, chevrons-up-down, arrow-up, arrow-down, trending-up, trending-down, minus, settings, log-out, external-link, layout-grid, circle-user, check, triangle-alert, circle-alert, sparkles, folder-kanban, ticket, car, message-square, book-open, activity, timer, list-checks, file-text, clipboard-list, braces`.
CRM additions (same library): `phone, calendar, mail, square-check, bell, plus, target, trophy, funnel, chart-bar, chart-pie, kanban, tag, layers, user-x, ban, trending-up`.

## 9. Do / Don't

**Do**
- Use only tokens from `css/variables.css`; neutrals are **Slate**, primary is **blue-600 `#2563eb`**, chrome is **navy `#001944`**.
- Keep the 44px navy header, 56px cluster rail, 240px side nav and the rounded light content panel on every page.
- Use 14.8px as the default text size (14px inside form controls), 13px in navigation, 11px uppercase for table headers.
- Use radius 4 for buttons/nav/toolbar controls, radius 8 for form inputs, and radius 12 + 1px border + shadow-xs for cards/tables.
- Use Lucide icons at stroke-width 2; 16–18px in UI, 13–15px inline.
- Use badges for status/stage, the defined stage map, and `tabular-nums` for all numbers.
- Express trends with `trending-up/down` icons in success-strong / danger-strong.

**Don't**
- Don't use zebra striping, heavy shadows, gradients on content, or pure black text.
- Don't use colors outside the palette (e.g., purple/pink) in content; chart series use `--chart-*` only.
- Don't put white cards directly on the navy chrome; content always sits in the `#f8fafc` panel.
- Don't use a different font, icon library, or square badges.
- Don't place large page titles (>18px) in the page header; the portal header is a compact strip.
- Don't open create/edit forms as centered modals or full pages; the portal uses the 576px right drawer.

## 10. Reference files
| File | Shows |
|---|---|
| `reference/01-accounts-list.jpg` | Shell, CRM side nav, page header with breadcrumb, table toolbar, rows, badges, row actions, pagination |
| `reference/02-opportunities-empty-state.jpg` | Empty state, sorted column header |
| `reference/03-new-opportunity-drawer-form.jpg` | Drawer form: labels, inputs, lookups, selects, date, textarea, footer buttons |
| `reference/04-user-menu.jpg` | Dark user dropdown, language toggle |
| `reference/portal-component-templates.txt` | Raw class lists of every `vone-*` component (for exact lookups) |

Live CRM data model notes: Opportunity stages are `Lead, Qualified, Proposal, Negotiation, Won, Lost`;
opportunity fields: Name*, Customer account, Owner, Stage, Type, Source, Expected close date,
Amount, Currency (EGP default), Parent opportunity, Description. Opportunity list columns: Name,
Customer, Stage, Amount, Currency, Expected close, Owner, Status, Actions.
