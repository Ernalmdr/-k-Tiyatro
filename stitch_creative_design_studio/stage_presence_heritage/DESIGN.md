---
name: Stage Presence & Heritage
colors:
  surface: '#fdf9f3'
  surface-dim: '#dddad4'
  surface-bright: '#fdf9f3'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f7f3ed'
  surface-container: '#f1ede7'
  surface-container-high: '#ebe8e2'
  surface-container-highest: '#e6e2dc'
  on-surface: '#1c1c18'
  on-surface-variant: '#574241'
  inverse-surface: '#31302d'
  inverse-on-surface: '#f4f0ea'
  outline: '#8a7170'
  outline-variant: '#ddc0be'
  surface-tint: '#a43a3c'
  primary: '#430007'
  on-primary: '#ffffff'
  primary-container: '#660b14'
  on-primary-container: '#ef7372'
  inverse-primary: '#ffb3b0'
  secondary: '#775a00'
  on-secondary: '#ffffff'
  secondary-container: '#fece57'
  on-secondary-container: '#735700'
  tertiary: '#420007'
  on-tertiary: '#ffffff'
  tertiary-container: '#6a0011'
  on-tertiary-container: '#fa6b6c'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdad8'
  primary-fixed-dim: '#ffb3b0'
  on-primary-fixed: '#410006'
  on-primary-fixed-variant: '#842327'
  secondary-fixed: '#ffdf98'
  secondary-fixed-dim: '#eec14b'
  on-secondary-fixed: '#251a00'
  on-secondary-fixed-variant: '#5a4300'
  tertiary-fixed: '#ffdad8'
  tertiary-fixed-dim: '#ffb3b0'
  on-tertiary-fixed: '#410007'
  on-tertiary-fixed-variant: '#8b1822'
  background: '#fdf9f3'
  on-background: '#1c1c18'
  surface-variant: '#e6e2dc'
typography:
  headline-xl:
    fontFamily: Playfair Display
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
  headline-xl-mobile:
    fontFamily: Playfair Display
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  headline-lg:
    fontFamily: Playfair Display
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 34px
  headline-md:
    fontFamily: Playfair Display
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 10px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-mobile: 0.75rem
  margin: 1.25rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
  space-2xl: 3rem
---

## Brand & Style

The design system is crafted for the theater community of İzmir Kâtip Çelebi University (İKÇÜ Tiyatro). It embodies the intimacy of backstage camaraderie, the timeless heritage of dramatic arts, and the refined elegance of classical theater curtains opening to an energized hall.

The target audience includes university student actors, directors, stage designers, technicians, and club administrators. The interface strikes a balance between academic credibility and theatrical romance: dignified, warm, and highly functional. Users should feel an immediate sense of stage belonging, artistic prestige, and effortless administrative clarity.

The visual style is **Classic Editorial & Contemporary Velvet**:
- **Editorial Typography:** Dramatic serif titles evoke play scripts, stage directions, and classical theater playbills.
- **Warm Tactile Foundations:** Cream, ivory, and soft vellum backgrounds replace cold digital white, providing a paper-like literary feel.
- **Deep Velvet Atmosphere:** Crimson, theatrical burgundy, and charcoal stage black deliver dramatic tension and contrast.
- **Subtle Modernism:** Clean geometric UI controls, floating navigational tabs, and accessible utility forms prevent the design from feeling vintage or obsolete.

## Colors

The palette draws directly from classical theater architecture—deep velvet drapery, polished brass stage hardware, soft warm stage lighting, and textured program paper.

### Palette Architecture
- **Primary (`#660B14`)**: Royal Burgundy / Kadife Kırmızı. Used for primary buttons, prominent title emphasis, active navigation states, and the hero theater mask insignia.
- **Secondary (`#C59B27`)**: Antique Stage Gold / Bronz. Used for accents, badges, success tags, role indicators, and delicate borders.
- **Tertiary (`#7F0E1B`)**: Dramatic Crimson. Used for interactive press states, gradient endpoints, and high-priority rehearsal alerts.
- **Neutral Light (`#FAF6F0`)**: Warm Ivory Canvas. Replaces harsh `#FFFFFF` to provide an organic, parchment-like canvas that reduces eye strain during evening rehearsals.
- **Neutral Dark / Stage Black (`#120F10`)**: Deep Velvet Shadow. Used for the dramatic dark theme, QR scanner viewports, and primary text contrast.

### Role States & Feedback
- **Surface Layer 1 (Base):** `#FAF6F0`
- **Surface Layer 2 (Cards & Sheets):** `#FFFFFF` with warm cream undertone `#F5EFEB`
- **Surface Layer 3 (Muted/Dividers):** `#E8DEC8` (Subtle gold-sand tint)
- **Status Attended (Present):** `#2A7A4C` (Forest velvet green)
- **Status Absent (Missed):** `#A82222` (Stage crimson alert)
- **Status Excused (Permitted):** `#C57E12` (Amber cue)

## Typography

The typographic hierarchy establishes clear structural drama between playbill elegance and functional legibility:

1. **Serif Display Voice (`Playfair Display`):** Reserved for screen headlines, modal titles, greeting banners, and formal club identity titles (`İKÇÜ TİYATRO`). Its high-contrast strokes and expressive serifs reflect the cadence of dramatic literature.
2. **Humanist Sans-Serif Functional Voice (`Plus Jakarta Sans`):** Powers form inputs, rehearsal schedules, role tags, and metadata labels. It ensures fast scanning under dim auditorium lighting and prevents visual fatigue.

All headline levels maintain snug tracking, while uppercase label tokens (`label-sm`) incorporate generous letter spacing to maximize legibility on dense attendance tables and time-sensitive QR screens.

## Layout & Spacing

The layout is built for fluid mobile-first handheld usage. It uses a single-column flow with contextual cards, optimized for one-thumb scanning while backstage or holding physical scripts.

- **Mobile Canvas (`< 480px`):** Edge margin is fixed to `1rem` (`16px`), offering edge-to-edge breathing room while maximizing horizontal space for tabular rehearsal metrics.
- **Tablet / Large Mobile Canvas (`481px - 768px`):** Edge margin expands to `1.5rem` (`24px`) with a maximum reading container width of `640px` centered.
- **Rhythm & Grid:** Based on a strict `4px` sub-grid scaled along an `8px` step cadence (`8px`, `16px`, `24px`, `32px`, `48px`). Inter-card vertical spacing is consistently `space-md` (`16px`), while sub-card content pairs use `space-sm` (`8px`).

## Elevation & Depth

Visual depth is expressed through soft, warm ambient shadows that mimic incandescent footlights rather than harsh cool-grey electronic drop-shadows.

1. **Ground Level (Canvas):** Tone `#FAF6F0` (Day) or `#120F10` (Stage Night). No elevation.
2. **Layer 1 (Card & Modular Cells):** Light ivory surface `#FFFFFF` elevated with ambient shadow: `0px 4px 16px rgba(102, 11, 20, 0.05)`, edged with a hairline border of `1px solid rgba(197, 155, 39, 0.2)` or `rgba(102, 11, 20, 0.08)`.
3. **Layer 2 (Floating Rehearsal / QR Action Modals):** `0px 12px 32px rgba(18, 15, 16, 0.12)`, offering crisp detachment for high-focus tasks.
4. **Active Hero (QR Scanner / Curtain Launch):** Rich directional spotlight glow using layered radial gradients (`radial-gradient(circle at center top, rgba(127, 14, 27, 0.35) 0%, rgba(18, 15, 16, 0.95) 75%)`).

## Shapes

The design system employs **Level 2 (Rounded)** shape geometry. 

- **Cards, Sheets & Containers:** Radiused at `1rem` (`16px`), pairing structured discipline with friendly student engagement.
- **Buttons, Form Inputs & Rehearsal Tiles:** `0.75rem` to `1rem` (`12px` - `16px`), providing tactile tap targets suitable for quick interactions.
- **Tags, Filter Chips & Floating Action Center (QR Button):** Fully pill-shaped (`9999px`) to distinguish actionable controls from static informational cards.
- **Theater Mask Graphic Anchors:** Contained within soft circular or squircle badges with gold-accented keylines.

## Components

### 1. Buttons
- **Primary Dramatic Button:** Solid velvet burgundy background (`#660B14`), text in warm ivory (`#FAF6F0`), font `Plus Jakarta Sans SemiBold`. Height `48px`, border radius `12px`. Hover/Active shifts to `#7F0E1B` with a subtle gold glow.
- **Secondary / Ghost Button:** Transparent background, `1.5px` border in `#660B14`, text in `#660B14`.
- **Gold Accent Button:** `#C59B27` background with stage black text `#120F10` for special calls to action (e.g., "Join Cast", "Generate Ticket").

### 2. Cards & Rehearsal Modules
- **Upcoming Rehearsal Card:** Features a two-part composition. Left-hand date badge (`Playfair Display` day number + uppercase month tag) separated by an ivory divider line; right-hand body details (Stage location, scene name, time slot). Border radius `16px`, background `#FFFFFF`, subtle outline `1px solid rgba(102, 11, 20, 0.08)`.
- **Role Selection Cards (Member vs. Admin):** Tall cards showcasing the theater mask iconography, clear microcopy, and a gold-tinted chevron disclosure indicator.

### 3. QR Code Generator & Scanner
- **Member Rehearsal Token:** High-contrast QR placed within a centered cream card, framed by a countdown progress indicator ring in `#C59B27`.
- **Admin Scanner Viewfinder:** Full-screen stage-black interface with a centered scanning reticle bordered by animated gold corner brackets and real-time status feedback toast.

### 4. Chips & Attendance Status Badges
- **Pill Chips:** Height `28px`, padding `0 12px`, uppercase `label-sm`.
- **"Attended":** Soft forest green background (`#E6F4EA`), text `#1D603A`.
- **"Excused":** Soft golden-amber background (`#FEF7E6`), text `#8F5C0A`.
- **"Absent":** Soft crimson background (`#FDE8E8`), text `#8C1D1D`.

### 5. Input Fields
- Enclosed input boxes with ivory fill (`#F5EFEB`), placeholder text in muted charcoal (`rgba(18, 15, 16, 0.45)`), focus border in burgundy (`#660B14`) with a soft gold outer spread (`0 0 0 3px rgba(197, 155, 39, 0.2)`). Height `48px`, radius `12px`.

### 6. Bottom Navigation Bar
- Warm ivory bar pinned to screen bottom with frosted blur (`backdrop-filter: blur(16px)`).
- Five destinations: Home, Schedule, Scan/QR (elevated circular hero button in primary burgundy with gold mask icon), Cast/Users, Profile. Active item indicated with `#660B14` tint and a subtle baseline dot.