# PL IKE vs IKZE Tax Calc

An offline-first Polish retirement account calculator comparing **IKE** (*Indywidualne Konto Emerytalne*) and **IKZE** (*Indywidualne Konto Zabezpieczenia Emerytalnego*) against a standard **19% Belka** taxable brokerage account.

## Features

- **2025 & 2026 Statutory Limits (MRPiPS)**:
  - **IKE (3× avg wage)**: 26,019.00 PLN (2025) / 28,260.00 PLN (2026)
  - **IKZE Standard (1.2× avg wage)**: 10,407.60 PLN (2025) / 11,304.00 PLN (2026)
  - **IKZE JDG / Business (1.8× avg wage)**: 15,611.40 PLN (2025) / 16,956.00 PLN (2026)
- **PIT Deduction & Exit Tax Modeling**: Supports 12% / 32% progressive PIT scale and 19% flat *podatek liniowy*, 10% IKZE qualified exit tax vs 0% IKE Belka tax, plus optional overflow allocation into IKE and PIT-refund reinvestment.
- **Exception Scenarios**: Collapsible advanced options for early withdrawal (*zwrot* — 19% Belka on IKE gains vs full-balance PIT on IKZE).
- **Exact Integer Grosze Arithmetic**: Deterministic year-by-year compounding in integer grosze (`1 PLN = 100 grosze`), zero external runtime dependencies, and clean A4 print report (`@media print`).
- **Bilingual UI (Beta)**: Polish (`pl`) and English (`en`), with automatic browser language detection and fallback to English.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/pl-ikze-ike/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes work offline using their last complete copy.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML** to save a standalone portable HTML file.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
