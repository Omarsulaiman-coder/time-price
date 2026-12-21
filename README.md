# KeepMoving.co.in — Money & Time Diagnostic Toolkit

> **"Stop guessing what your time actually pays."**

KeepMoving.co.in is a 100% client-side, privacy-first money and time diagnostic web app. Everything runs locally in your browser with zero accounts, zero tracking, and zero server-side storage of personal numbers.

## Tools Included
- **01 · True Hourly Wage** (`#/wage`) — Real net pay per hour after commute expenses, transit time, and unpaid overtime.
- **02 · Phone Life-Cost** (`#/phone`) — 10×10 horizon matrix projecting daily phone usage over 24h or 16h waking-day windows.
- **03 · Doomscroll Receipt** (`#/receipt`) — Printable thermal habit slip converting daily scrolling into annual hours, Potential Time Value, thumb distance, and books equivalent.
- **04 · Device Ledger** (`#/ledger`) — Unified diagnostic summary, dated check-in snapshots, CSV/JSON backups, and Annual Report export.
- **05 · Should I Buy This?** (`#/buy`) — Converts any purchase price into real working hours, 8h shifts, and % of monthly net pay.
- **06 · Job Offer Comparator** (`#/compare`) — Side-by-side comparison of Office vs. WFH/Hybrid roles after commute and overtime.
- **07 · Subscription Bleed** (`#/subs`) — Audits recurring spend, work hours required, and 10-year compounded opportunity cost.
- **08 · 30-Day Reclaim Plan** (`#/reclaim`) — Action tracker logging daily hours and money reclaimed over 30 days.
- **09 · Protocol & Field Guide** (`#/protocol`) — Open formulas, privacy caveats, direct single-tool campaign links, and the printable 4-page A4 PDF User Guide (`/keepmoving-user-guide.pdf`).

## Single-Tool Focus Links (Lead With One Tool)
Share any calculator directly without dumping visitors into the full 8-tool hub:
- Doomscroll Receipt (focused): `/#/receipt?focus=1`
- True Hourly Wage (focused): `/#/wage?focus=1`
- Job Offer Comparator (focused): `/#/compare?focus=1`
- Phone Life-Cost (focused): `/#/phone?focus=1`
- Should I Buy This? (focused): `/#/buy?focus=1`
- Subscription Bleed (focused): `/#/subs?focus=1`
- 30-Day Reclaim Plan (focused): `/#/reclaim?focus=1`

You can also use query-style entry such as `/?tool=receipt&focus=1` or `/?lead=wage&focus=1`. Only static tool slugs and the `focus=1` flag are ever read from URLs—personal numbers are never serialized into URLs.

## Privacy Mode (`[P]`)
Press `P` anytime (or toggle **Privacy** in the header) to replace sensitive financial figures and age values in both DOM views and exported PNG cards with amber-hatched `REDACTED` blocks (never CSS `filter: blur()`).

## Local Development & Verification
```bash
npm install
npm run lint
npm run build
npx tsx --test src/lib/routing.test.ts
```

## Disclaimer
All calculations, verdicts, and exported reports are illustrative personal diagnostics for reflection and planning only—not financial, tax, medical, or legal advice.
