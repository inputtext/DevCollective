# DevCollective • Forward D identity

## Status
New brand system: Forward D. Replaces the legacy terminal chevron in Navbar, Sidebar and browser favicon.

## Icon meaning
- **D**: DevCollective
- **Forward-cut triangle**: learning, growth and shipping
- **Open space**: members creating together

## Color and shade
- Midnight navy tile: `#0C1422` – `#1B2639`
- Satin cool blue highlight: `#9BD9FF`
- Azure: `#61AAED`
- Cobalt: `#4569C8`
- Violet: `#7569D0`
- Soft lavender edge: `#BEA4E3`

Avoid overly saturated pink/candy finishes or complex micro-details at favicon size.

## Asset reference
- `public/brand/forward-d.svg` — transparent vector for flat surfaces
- `public/brand/forward-d-app.svg` — full-size app and PWA icon
- `public/favicon.svg` — separately simplified small-size browser icon
- `public/site.webmanifest` — installable browser icon metadata
- `src/components/BrandMark.tsx` — shared React component

## UI integration
The public navbar and desktop sidebar reference the same local brand asset. The logo is decorative inside an already named navigation button, so the icon image has an empty alt and is hidden from assistive technologies.

## Follow-up
SVG app icons work on modern Chromium/Firefox platforms. Before shipping a native mobile app or an Apple Home Screen experience, export a maskable and touch-icon PNG set from the same master vector and test on the target device. Those PNG assets are not added in this pass.
