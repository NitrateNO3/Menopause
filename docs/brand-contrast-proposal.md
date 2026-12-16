# Brand-pink contrast proposal (for client approval — NOT applied)

Nothing in this document is live or merged into the site's CSS. The site still uses the current
colours. The two options are separate stylesheets in `docs/brand-contrast/` that the site does not
import. On approval, the chosen file's rules are copied into `src/styles/global.css`.

## The issue

The logo pink `--rose: #ef5da2` is too light for text on the cream background and too light behind
white text. These are the only colour-contrast failures left in Lighthouse (accessibility score 96).

| Element | Now | WCAG AA needs |
|---|---|---|
| Hero emphasis "Openly." (43–80 px) | `#ef5da2` on cream **2.96:1** | 3:1 (large text) |
| Ribbon words, pink hero bubble, pink shelf book | white on `#ef5da2` **3.11:1** | 4.5:1 |
| Episode shelf labels on light / deep-rose books (11–13 px) | **3.54–4.36:1** | 4.5:1 |
| WhatsApp share button (WhatsApp green) | white on `#1f8f4e` **4.12:1** | 4.5:1 |
| Logo wordmark "MENOPAUSE" | `#ef5da2` on cream 2.96:1 | **Exempt**: WCAG 1.4.3 excludes logotypes. No change proposed. |

## Options

**Option A (recommended): change text colours only.** `docs/brand-contrast/option-a.css`
* The logo pink stays the ribbon, bubble and book background. The words on it use the logo's own
  ink colour `#241f20` (5.23:1).
* Hero "Openly.": `#ef5da2` → `#eb599f` (3.09:1). The difference is below what the eye can see
  (ΔE 1.1).
* Shelf labels use the existing `--rose-dark` / white tokens, and the 85% opacity on the episode
  number is removed.
* WhatsApp green `#1f8f4e` → `#138848` (4.52:1, ΔE 2.3).

**Option B: keep the white lettering, use a deeper pink behind it.** `docs/brand-contrast/option-b.css`
* Ribbon, pink bubble and pink book: `#ef5da2` → `#ce3e86` (4.51:1 with white). This is a visible
  deepening on those surfaces (ΔE 9.3). The logo itself is unchanged.
* The hero, shelf and WhatsApp changes are the same as A.

## Before / after

`docs/brand-contrast/comparison.png` puts Current, Option A and Option B side by side for the hero
(desktop and mobile), ribbon, episode shelf and share buttons. Individual crops are
`docs/brand-contrast/<area>-before|option-a|option-b.png`.

## Verification

Lighthouse accessibility was run on 5 pages × mobile and desktop for each variant (local build,
option CSS appended to a throwaway copy):

| Variant | Accessibility | Contrast failures | Remaining |
|---|---|---|---|
| Current | 96 on all 10 runs | 33 | hero emphasis, bubbles, ribbon, shelf, WhatsApp, logo |
| Option A | 96–100 | 9 | logo wordmark only (exempt) |
| Option B | 96–100 | 9 | logo wordmark only (exempt) |

The pages scoring 96 under A/B are flagged only for the logo wordmark, which is exempt. Lighthouse
still counts it, and it would only clear if the logo colour changed, which is not proposed.

**Decision needed:** approve Option A, Option B, or neither.
