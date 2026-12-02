# Meridian Health Studio
A fictional healthcare website demo by Dyvona, built with semantic HTML, responsive CSS, original vector artwork, and dependency-free JavaScript.

**Demonstration only.** The clinic, providers, and times are fictional. The appointment preview has no personal or medical fields. There is no backend, persistent client storage, analytics, or booking integration. Patient use would require secure production systems, content verification, and appropriate privacy and compliance review.

## Run locally
```sh
python3 -m http.server 8080
node --test
```

Open http://localhost:8080. The demo can be deployed to any static HTTP host. The visit desk includes searchable provider and location directories, a compare view, guided walkthroughs, sample week scheduling, checklist export, and a privacy-safe calendar example. Test all service filters, booking preselection, invalid service/provider/slot combinations, the completion screen, retry, native dialog dismissal, and phone-width layouts.

## Reproducible browser test
```sh
npm ci
npx playwright install chromium
npm run test:browser
```

The test runs against a private localhost port by default. Set `DEMO_URL` for a deployed smoke test, `DEMO_SCREENSHOT` for a real 1440×900 capture, and `DEMO_CHROMIUM` for a compatible preinstalled browser. The test verifies the clinician directory, three-step appointment walkthrough, keyboard focus, 320px and 390px layouts, no-JavaScript fallback, and absence of network/storage writes during the walkthrough.

## Iteration notes
1. Replaced platform-dependent CTA emoji with vector-like CSS details and refined hero-to-services spacing.
2. Added a review step, retained choices while editing, and reset the walkthrough for a new visit.
3. Improved dialogue announcements, touch targets, and high-contrast mode support.
4. Added a no-script booking guard and prioritized the local, dimensioned hero asset.
5. Added a reproducible browser regression suite covering the full workflow and privacy behavior.

For the ten feature and refinement passes, see [Visit desk acceptance evidence](docs/visit-desk.md).
