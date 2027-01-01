# REDESIGN.md: new look and phone install for Zuvi Wallet

Source of truth for this work. Read `README.md` and this whole file before changing anything.
`README.md` rules still apply. For design only, this file replaces the old colours, font and shapes.

## 1. Goal
Make the wallet look exactly like the owner's business management app (`abdool881/zuvi-app`),
and make it installable on Android and iPhone. Behaviour does not change.

## 2. Rules
- Keep plain CSS. No Tailwind, no UI library.
- Do not copy business features (sales, stock, Naira, currency switch). Zuvi Wallet stays global.
- Do not invent designs. Use the values below; if something is not covered, ask the owner.

## 3. Design values

| Variable | Light | Dark |
|---|---|---|
| page (`--bg`) | #FFFFFF | #0E0E0E |
| surface (`--surface`) | #F4F4F4 | #1A1A1A |
| ink (`--text`) | #0E0E0E | #F5F5F5 |
| muted (`--muted`) | #5C5C5C | #A3A3A3 |
| hero card | #0E0E0E | #242424 |
| hero text | #FFFFFF | #FFFFFF |
| money in | #0F7A3D | #4ADE80 |
| money out / error | #C62828 | #F87171 |

- No maroon, deep green or other accent. Links and focus rings use ink.
- Coin and network logos keep their own colours.
- Define colours once as variables. No hard-coded colours in components.
- Dark mode is `body.dark` and is the default.
- Font: Instrument Sans 400 and 600, self-hosted. No 700 or 800.

## 4. Components
- Page: 16px side padding. Phone first, must work at 320px. Keep the existing tablet and desktop layouts.
- Title: 24px, weight 600.
- Cards: 24px radius, 24px padding, surface background, no shadow.
- Buttons: full pill, at least 44px tall, 20px side padding, weight 600.
  Primary is ink with page-colour text. Secondary has no fill.
- Icon buttons: 44px circle. In the header they sit on surface.
- Inputs and selects: full pill, at least 44px, surface background, 14px muted label above.
  Text in inputs is at least 16px so iPhone does not zoom.
- Header: round profile button left, beside the logo; theme button and wallet button right.
- Balance: black hero card. Label with a plain eye button beside it. Amount 36px weight 600,
  decimals 20px at 60% opacity. Main action is white with black text; other actions have a
  1px border of white at 40%.
- Bottom bar: a floating pill with four icons (no labels) and a separate round search button for Explore,
  16px from the edges, 64px tall, surface background, thin border. The active item has a lighter pill
  and a lavender (`--nav-accent`) icon. This is the one exception to the no-accent rule.
- Side menu: 288px wide, 24px radius on the right corners, page background, rows are
  surface pills at least 44px tall. Backdrop is #0E0E0E at 60%. Keep its open and swipe behaviour.
- Pop-ups and sheets: 24px radius, page background.
- Logo, wordmark and favicon: black and white, same shapes. Do not redraw them.
- Also update `theme-color` in `index.html` (follow light/dark) and the Privy `accentColor`
  in `app/wallet/PrivyHost.tsx` (appearance only).

## 5. Phone install
- Manifest: name "Zuvi Wallet", short name "Zuvi", standalone display, colours from section 3,
  icons 192px, 512px, maskable 512px, and a 180px apple-touch-icon.
- Cache only the app's own files. Never cache `/api/*`, balances, prices, history, quotes or
  any third-party request. Load `config.js` network first.
- A new release must reach installed phones without reinstalling.
- Respect safe areas (`viewport-fit=cover` and `env(safe-area-inset-*)`).
- Check that `vercel.json` serves the manifest and service worker correctly.
