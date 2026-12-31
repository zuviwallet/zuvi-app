# REDESIGN.md: new look and phone install for Zuvi Wallet

Source of truth for this work. Read `README.md` and this whole file before changing anything.
`README.md` rules still apply. For design only, this file replaces the old colours, font and shapes.

## 1. Goal
Make the wallet look exactly like the owner's business management app (`abdool881/zuvi-app`),
and make it installable on Android and iPhone. Behaviour does not change.

## 2. Rules
- Change styling and presentation only. Do not change wallet, signing, send, swap, buy, referral,
  sync, server, API or database logic.
- Keep every route, screen, tab, feature and piece of wording.
- Keep plain CSS. No Tailwind, no UI library.
- Do not copy business features (sales, stock, Naira, currency switch). Zuvi Wallet stays global.
- Do not invent designs. Use only the values below. If something is not covered, reuse the closest
  part; if still unclear, ask the owner.
- Only new libraries allowed: `@fontsource/instrument-sans` and `vite-plugin-pwa`. Ask for any other.
- Work on the `redesign` branch. Never push to `main` until the owner approves the merge.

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
| due (text on background) | #8A5A00 on #FBEFD6 | #FBBF24 on #3A2E12 |
| pending (text on background) | #1F5FBF on #E3EDFB | #93C5FD on #172A46 |

- No maroon, deep green or other accent. Links and focus rings use ink.
- Coin and network logos keep their own colours.
- Define colours once as variables. No hard-coded colours in components.
- Dark mode stays on `body.dark`.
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
- Bottom bar: floating pill at every screen width (no side bar), 16px from the edges, surface
  background, 4px padding. Icon 20px, label 12px. Active item is an ink pill with page-colour text; others muted.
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

## 6. Clean code
- Read the markup that uses a class before changing or deleting it.
- Replace old styles; never add overrides on top of them.
- Delete unused classes, variables, fonts, files and libraries in the same change.
- Phone styles go in `index.css`, larger screens in `responsive.css`.
- No commented-out code, debug logs, unused imports or unexplained TODOs.
- Smallest change that does the job. No unrelated rewrites.

## 7. Phases
Do one phase at a time. Give a short plan and wait for "go".

| # | Phase | Done when | Status |
|---|---|---|---|
| 1 | Foundation: branch, colours, font, radius, spacing, logo, favicon, Privy accent | No maroon, green or Manrope remains | Done, not typechecked, built or viewed. --line is a 10% ink tint (confirm). polish.css merge moves to phase 2 |
| 2 | Shared parts: header, bottom bar, buttons, inputs, sheets, side menu, messages | Every tab and pop-up matches | Done, not viewed |
| 3 | Wallet screen: balance card, actions, coin list, asset details | Hide balance still works | Done. Actions moved into the hero card. Hide balance not tested |
| 4 | Send, Receive, Swap, Trade, Buy | Every form and picker works | Done, not viewed. Send, swap and buy not tested |
| 5 | History, Profile, security, referrals, terms, empty/loading/error states | No old style left | Done, not typechecked, built or viewed |
| 6 | Phone install | Installs on a real Android and iPhone; login tested | Code added (done before phases 3 to 5). Not tested on a phone, login not tested |
| 7 | Final check, update `README.md` design section and file map, merge | Owner approves | README updated, pushed to main without typecheck or build. Some override rules remain at the end of index.css |

## 8. After every phase
1. Run `npm run typecheck` and `npm run build`.
2. Search for leftovers (old colours, fonts, unused classes).
3. Check light and dark at 320px, phone and desktop widths.
4. Commit, then update the status above with what was done and known issues.
5. Report honestly. Say what was not tested; never claim login, send, swap or buy work
   unless tried with a real account.
