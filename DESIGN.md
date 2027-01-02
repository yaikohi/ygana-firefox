---
name: Ygana
description: Fogged glass for calm Japanese reading controls on the web.
colors:
  fog-ground: "#e8efee"
  night-ground: "#0c1917"
  reading-card: "#f7fbfa"
  night-card: "#132421"
  raised-card: "#ffffff"
  night-raised-card: "#172c28"
  ink: "#102522"
  night-ink: "#e9f4f1"
  muted-slate: "#46615c"
  night-muted-slate: "#abc3bd"
  moss-accent: "#1c5b53"
  night-moss-accent: "#9ed9cf"
  accent-contrast: "#f7fcfa"
  night-accent-contrast: "#061b18"
  control-edge: "#5e817a"
  night-control-edge: "#6b8f88"
  fog-line: "rgba(16, 37, 34, 0.14)"
  night-line: "rgba(233, 244, 241, 0.16)"
  glass-light: "rgba(247, 251, 250, 0.62)"
  glass-dark: "rgba(19, 36, 33, 0.6)"
  segment-tint: "rgba(16, 37, 34, 0.07)"
  danger: "#9b2c22"
  night-danger: "#ffb4aa"
  success: "#1d6245"
  night-success: "#8fd6b2"
  tooltip-surface: "#f7fbfa"
  tooltip-ink: "#102522"
  tooltip-muted: "#3f5f59"
  tooltip-night-surface: "#10201e"
  tooltip-night-ink: "#ecf6f3"
  tooltip-night-muted: "#b2c8c2"
  tooltip-edge: "#5e817a"
  tooltip-night-edge: "#6b8f88"
typography:
  display:
    fontFamily: "\"Hiragino Kaku Gothic ProN\", \"Hiragino Sans\", \"Yu Gothic UI\", \"Meiryo\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "\"Hiragino Kaku Gothic ProN\", \"Hiragino Sans\", \"Yu Gothic UI\", \"Meiryo\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 650
    lineHeight: 1.35
  body:
    fontFamily: "\"Hiragino Kaku Gothic ProN\", \"Hiragino Sans\", \"Yu Gothic UI\", \"Meiryo\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  intro:
    fontFamily: "\"Hiragino Kaku Gothic ProN\", \"Hiragino Sans\", \"Yu Gothic UI\", \"Meiryo\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  hint:
    fontFamily: "\"Hiragino Kaku Gothic ProN\", \"Hiragino Sans\", \"Yu Gothic UI\", \"Meiryo\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "\"Hiragino Kaku Gothic ProN\", \"Hiragino Sans\", \"Yu Gothic UI\", \"Meiryo\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
  reading-preview:
    fontFamily: "\"Hiragino Kaku Gothic ProN\", \"Hiragino Sans\", \"Yu Gothic UI\", \"Meiryo\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1.8
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  hairline: "2px"
  reading: "5px"
  segment: "7px"
  control: "8px"
  compact-panel: "10px"
  tooltip: "12px"
  field: "14px"
  panel: "16px"
  shell-mobile: "18px"
  shell: "22px"
  pill: "999px"
spacing:
  tight: "2px"
  compact: "4px"
  dense: "6px"
  base: "8px"
  gutter: "10px"
  card: "12px"
  card-relaxed: "14px"
  section: "16px"
  shell: "20px"
  shell-bottom: "28px"
  measure: "66ch"
components:
  chrome-frame:
    backgroundColor: "{colors.glass-light}"
    rounded: "{rounded.shell}"
    padding: "20px 28px 28px"
  reading-card:
    backgroundColor: "{colors.reading-card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "14px"
  field-card:
    backgroundColor: "{colors.reading-card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "12px 16px 14px"
  segment-control:
    backgroundColor: "{colors.segment-tint}"
    textColor: "{colors.muted-slate}"
    rounded: "{rounded.compact-panel}"
    padding: "4px"
  segment-selected:
    backgroundColor: "{colors.raised-card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.segment}"
    padding: "8px 12px"
  secondary-button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.compact-panel}"
    padding: "8px 14px"
    height: "36px"
  text-button:
    backgroundColor: "transparent"
    textColor: "{colors.moss-accent}"
    padding: "4px 2px"
    height: "28px"
  checkbox:
    textColor: "{colors.ink}"
    size: "20px"
  switch-track:
    backgroundColor: "{colors.moss-accent}"
    rounded: "{rounded.pill}"
    width: "46px"
    height: "28px"
  switch-thumb:
    backgroundColor: "{colors.reading-card}"
    rounded: "{rounded.pill}"
    size: "22px"
---

# Design System: Ygana

## Overview
**Creative North Star: "Fogged Glass"**

Ygana is a reading aid that should recede until a reader needs it. Its surfaces are pale, quiet and slightly cool, like a pane of fogged glass with a few droplets suspended in it. The glass belongs to the frame only: every reading sample, setting card and dictionary tooltip sits on an opaque surface so the words stay legible.

Light and dark are two skies of the same place. Light uses a mist-grey ground with pale reading cards and deep moss ink; dark drops into a night-teal ground with deeper green cards and pale sea-glass accents. The product has no photographic imagery; its only illustration is the droplet brand mark.

Motion is sparse and literal. Condensation clears around the active tab or segmented option, the selection highlight slides with a short damp sheen, and the site switch releases a single ripple. Nothing fades in on load and nothing loops.

**Key Characteristics:**
- Cool fog-grey and night-teal grounds with moss/sea-glass accents and high-contrast ink.
- Translucent blurred chrome with droplet speckling; opaque cards for every reading surface.
- Japanese-first gothic interface type with a compact 12–16px ramp and one large reading preview.
- Rounded, soft-edged controls that stay conventional and keyboard-operable.
- One authored motion moment at the active control, plus a single switch ripple; reduced-motion respected.

## Colors
A misty neutral field with one grounded moss accent and a pale sea-glass counterpart in dark mode.

### Primary
- **Moss Ink** (`#1c5b53`): Primary action accent, brand mark, focus ring, checked controls and checked segment text in light theme.
- **Sea Glass** (`#9ed9cf`): The dark-theme counterpart for the same roles, including focus rings and active accents.
- **Accent Contrast** (`#f7fcfa` / `#061b18`): Text or thumb fill placed directly on the accent.

### Neutral
- **Fog Ground** (`#e8efee`): Light page background, layered with soft radial sheen and a cool blue-grey pool at the lower right.
- **Night Ground** (`#0c1917`): Dark page background carrying the same radial layering.
- **Reading Card** (`#f7fbfa` / `#132421`): Opaque card surface for previews, settings, site cards and empty states.
- **Raised Card** (`#ffffff` / `#172c28`): Opaque active segment and tooltip sample surface.
- **Ink** (`#102522` / `#e9f4f1`): Primary text.
- **Muted Slate** (`#46615c` / `#abc3bd`): Hints, secondary labels and inactive tab text.
- **Control Edge** (`#5e817a` / `#6b8f88`): Borders for buttons, switches, color inputs and the tooltip.
- **Hairline** (`rgba(16, 37, 34, 0.14)` / `rgba(233, 244, 241, 0.16)`): Card and divider borders.

### Semantic
- **Moss Success** (`#1d6245` / `#8fd6b2`): Saved status text.
- **Ember Danger** (`#9b2c22` / `#ffb4aa`): Load errors and error status text.
- **Glass Tint** (`rgba(247, 251, 250, 0.62)` / `rgba(19, 36, 33, 0.6)`): Blurred shell background.

### Named Rules
**The Opaque Reading Rule.** Translucent glass belongs to the shell and its border only; previews, field cards, site cards, empty states and dictionary tooltips stay on solid `Reading Card` surfaces.

**The Two-Sky Rule.** Light and dark are explicit, complete palettes controlled by `data-theme`; dark is not an inverted filter and every dark token is chosen for its own contrast.

## Typography
**Display / Body / Label-Mono Fonts:** `"Hiragino Kaku Gothic ProN", "Hiragino Sans", "Yu Gothic UI", "Meiryo", ui-sans-serif, system-ui, sans-serif`; hex values use `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`. The interface voice is a compact Japanese-first gothic stack that keeps Latin and kana on the same metric rhythm.

### Hierarchy
- **Display** (650, 30px, line-height 1.2, tracking -0.02em; 26px on narrow options): Options page title.
- **Headline** (650, 16px, line-height 1.35): Section headings and preview headings.
- **Intro** (400, 15px, line-height 1.55): One-line page purpose under the title.
- **Body / Label** (400, 14px and 13px, line-height 1.55): Card legends, control labels and copy.
- **Reading preview** (400, 28px, line-height 1.8): The large `情報` sample in popup and options; the furigana `<rt>` scales with the selected Compact, Comfortable (default), or Large preset and sits in a left-aligned overlay above the sample so base characters keep their spacing. Page annotations use native ruby with `ruby-align: start` and left text alignment.
- **Hint** (400, 12px, line-height 1.5): Supporting notes, capped at 66ch.
- **Mono** (400, 12px, tabular numerals): Hex color outputs only.

### Named Rules
**The Measured Hint Rule.** Supporting notes stop at 66ch and never stretch the full options column.

**The Aligned Reading Rule.** Furigana bases sit left-aligned; preview readings float in their own overlay above the sample instead of stretching base characters, and page annotations align native ruby to the start.

## Layout
The options page is a single centered column, `max-width: 720px`, with `14px` top margin and `20px 28px 28px` shell padding; narrow screens (`max-width: 480px`) reduce the shell to `calc(100% - 24px)` with `20px 14px 26px` padding. The popup is a fixed `360px` column with `14px 14px 12px` shell padding.

The popup opens with a persistent site row card above the two-tab bar; it shows **Current site**, the exact hostname, the site switch, status, and the hostname-only hint on every tab. **Reading** is selected on every open and carries only the appearance status/load error, preview, hover-only checkbox, Reading style segmented control, and **More appearance settings**. **Vocabulary** is the quick surface: **Vocabulary** heading with **Open vocabulary manager**, status, conditional **Also add new saves to** custom-list selector, **Recent history** up to five entries with Saved indicators and Save/Update saved word, and pause/resume with hint; the full-page **Ygana Vocabulary** manager owns complete history, lists, export, and danger-styled **Clear history** behind a confirmation dialog.

Spacing follows a tight 2/4/6/8/10/12/14/16px rhythm: cards sit `10px`–`12px` apart, sections `16px` apart, and the popup tabs sit `12px` above content. Controls wrap to a vertical stack on narrow screens, and long hostnames wrap anywhere instead of truncating.

## Elevation & Depth
Depth is a thin layer of glass over a soft ground. The shell carries a large ambient shadow and an inset top highlight; raised segments, tab indicators and tooltip samples use a small contact shadow. The glass frame blurs and slightly saturates the background with `backdrop-filter: blur(18px) saturate(1.05)`.

**Shadow Vocabulary**
- Shell lift: `0 18px 48px rgba(23, 49, 47, 0.14)` (light) / `0 20px 52px rgba(0, 0, 0, 0.38)` (dark).
- Glass highlight: `inset 0 1px 0 rgba(255, 255, 255, 0.58)` (light) / `inset 0 1px 0 rgba(158, 217, 207, 0.18)` (dark).
- Selected segment/tab: `0 1px 4px rgba(0, 0, 0, 0.12)`.
- Tooltip: `0 12px 32px rgba(0, 0, 0, 0.28)`.
- Switch thumb: `0 1px 3px rgba(0, 0, 0, 0.28)`.

### Named Rules
**The Condensation Rule.** Motion is limited to the active-control sheen, the sliding tab indicator and the switch ripple; the page does not fade in, sweep artifacts or run ambient loops.

## Shapes
Radii step up with surface size: 2px furigana backing, 5px reading highlight, 7px segment option, 8px tab/indicator/color input, 10px segmented track and buttons, 12px tabs and tooltip, 14px field cards, 16px preview/site/empty cards and popup shell, 18px narrow options shell, 22px desktop options shell, and a full pill for the switch. Borders are one-pixel hairlines in light and dark, with the glass frame using a lighter translucent edge.

## Components
- **Fog Chrome Frame.** A blurred translucent shell (`fog-chrome`) with droplet-speck radial background, a 1px translucent edge, inset highlight and ambient shadow; it holds the header, persistent site row, cards and tabs without swallowing them; the popup has no global footer.
- **Preview Card.** Opaque `Reading Card` with a 16px radius, a header row (`Preview` + `always shown`), the preview hint directly beneath that row before the sample, a large ruby sample (`情報を読む`) whose reading sits in a left-aligned overlay so base characters keep their spacing, and an opaque tooltip sample showing `情報` with its inline reading and meaning.
- **Field Card.** Opaque card (`radius 14px`, `padding 12px 16px 14px`) with a floating legend, supporting hint and a control. Used for theme, furigana colors, reading style, reading script, reading visibility and dictionary options.
- **Segmented Control.** Two-column or three-column track with a tinted background, 4px padding and a raised selected option; the selected option gets a 0.18s color/background transition, and the track’s condensation mask clears around the checked side.
- **Tab Bar.** Two-column popup navigation (**Reading**, **Vocabulary**, with **Reading** selected on every open) with a half-width raised sliding indicator (`transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)`), a 520ms one-shot sheen, and a condensation mask that clears around `--tab-x`; keyboard arrow/Home/End handling and reduced-motion collapse remain.
- **Site Row.** Persistent opaque card above the popup tabs (radius 14px) with **Current site**, exact hostname that wraps anywhere without horizontal overflow, switch labelled `Enable Ygana on this site`, live status, and the hint **Applies to this hostname only. Changes update open tabs.**; unsupported, loading, error/retry, saving, and failed-save rollback states remain on every tab.
- **Secondary Button.** Transparent outlined button with 10px radius, 36px minimum height, hover tint, 1px active press and 0.55 disabled opacity.
- **Text Button.** Underlined accent link-style button used for the header **Options** link and **More appearance settings**; minimum 28px height, hover shifts to ink, visible focus ring.
- **Confirmation Dialog.** Reuses the duplicate-prompt modal pattern: backdrop with `role="dialog"` and `aria-modal="true"`, heading/label, initial focus on **Cancel**, Escape cancels, and focus returns to the trigger. The manager's danger-styled **Clear history** action opens it to explain that only history is removed while saved words and lists remain; quick surfaces omit clear history, lists summary, and export.
- **Check Row.** Full-width row with stacked title + hint on the left and a 20px native checkbox on the right, separated with a hairline divider between rows.
- **Toggle Switch.** Pill track (46×28px) with a 22px thumb translated 18px when checked; checked track uses the accent, thumb uses accent contrast, and toggling runs a 380ms damp-ripple ring.
- **Dictionary Tooltip.** Fixed overlay (`max-width: min(24rem, calc(100vw - 16px))`) on an opaque surface with 12px radius, 13px text, hairline dividers and accent reading text; it never receives pointer events.

## Do's and Don'ts
### Do:
- **Do** keep every reading surface opaque and put glass only on the chrome frame.
- **Do** provide both complete light and dark token sets, with explicit `data-theme` selection.
- **Do** cap hints at 66ch and keep the options column at 720px.
- **Do** place the preview hint directly under the `Preview` header row and keep reading preview ruby left-aligned above its base characters.
- **Do** preserve visible focus rings, keyboard operation and the reduced-motion collapse.
- **Do** keep motion tied to the active control: tab indicator/sheen, segment selection and switch ripple.

### Don't:
- **Don't** apply `backdrop-filter` or translucent fill to previews, cards or dictionary tooltips.
- **Don't** add page-load fade-ins, ambient loop animations or decorative sweeps beyond the active-control sheen.
- **Don't** introduce photographic images or icon libraries; the droplet brand mark is the only illustration.
- **Don't** replace native input controls with pointer-only divs or remove focus-visible outlines.
- **Don't** let preview readings stretch or spread the base characters; keep furigana in a left-aligned overlay and page annotations aligned to start.
- **Don't** invent flashcard settings in the empty state before the feature exists.
