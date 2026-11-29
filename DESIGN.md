# DESIGN.md — Design Engineering System («БыстроШеф AI»)

> Основано на принципах Emil Kowalski (`emil-design-eng`, `animate`, `choreograph`, `apple-design`, `ask-sonner`, `pick-ui-library`, `review-animations`).

## Surfaces & Depth

- **Elevated cards (`.surface-card`, `.surface-raised`) separate from the canvas with hairline translucent shadows, never heavy solid 1px borders.**
  - Light: `box-shadow: 0 0 0 1px rgba(23, 20, 18, 0.06), 0 1px 2px rgba(23, 20, 18, 0.04), 0 10px 28px -10px rgba(23, 20, 18, 0.08)`
  - Dark: `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.08), 0 12px 32px -12px rgba(0, 0, 0, 0.55)`
- **Translucent chrome (`.surface-chrome`):** sticky header uses `backdrop-filter: blur(20px) saturate(180%)` with an eased bottom scroll edge fade instead of a harsh divider. Degrades to opaque background under `@media (prefers-reduced-transparency: reduce)`.

## Color

- **Canvas:** Warm alabaster `#FAF9F7` (light) / Obsidian carbon `#0E0D0C` (dark).
- **Surface:** Pure white `#FFFFFF` (light) / Raised charcoal `#171513` (dark).
- **Ink:** Deep espresso `#171412` (light) / Crisp ivory `#F5F2EE` (dark).
- **Primary Accent:** Burnt Terracotta `#D94E1F` (hover `#BF4116`, dark `#F97316`).
- **Semantic Status:** Botanical Emerald for active `AQ.` vault & pantry match; Crimson for `AIza*` legacy block and PII leaks.

## Typography

- **Fonts:** `Manrope` (Cyrillic-native geometric/humanist sans) + `JetBrains Mono` (keys `AQ.`, timers, model IDs, token counts).
- **Size-specific tracking:** Display/H1 `-0.03em` (`line-height: 1.06`), H2 `-0.025em` (`line-height: 1.15`), body `0` (`line-height: 1.6`, `max-width: 65ch`).
- **Tabular numbers:** Always apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to timers, servings, calories, token counters, and latency readouts.
- **Pluralization:** Always format Russian counts with `pluralizeRu` (`Intl.PluralRules('ru')`).

## Motion & Choreography

- **Easing tokens (never built-in `ease-in`):**
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` — entrances, exits, press feedback.
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` — on-screen movement & `clip-path` tab indicator.
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` — mobile bottom sheet & drawers.
- **Durations:** Button press `160ms`; popovers/selects `180–220ms`; modals `250ms` enter / `180ms` exit; drawers `420ms`.
- **Physicality:**
  - Every pressable button/chip uses `.pressable` (`:active { transform: scale(0.97) }`).
  - Never animate from `scale(0)` — always start from `scale(0.96)` + `opacity: 0`.
  - Modals stay `transform-origin: center`; anchored panels (`AgentWidget`) use `transform-origin: bottom right`.
  - Never use `transition: all` — list exact compositor properties (`transform`, `opacity`, `background-color`, `color`, `box-shadow`).
  - Hover elevation strictly gated inside `@media (hover: hover) and (pointer: fine)`.
  - `prefers-reduced-motion: reduce` collapses movement/staggers to gentle opacity fades.

## Curated Libraries

- **Toasts:** `sonner` (`<Toaster />` mounted once in root provider, `richColors`, synced with `next-themes`).
- **Springs & Exit Transitions:** `motion` (`motion/react` with `<MotionConfig reducedMotion="user">`).
- **State & Classes:** `zustand`, `clsx`, `next-themes`.
