# Meridian visit desk: features and evidence

This is a fictional studio and a software showcase. The app accepts no patient details, sign-in, or booking requests. Search and checkbox state stay in page memory; the user may explicitly download a generic calendar file or a synthetic checklist. No write API or analytics is configured.

## Ten additions and ten refinement loops

Each numbered feature was reviewed, refined, then rechecked against the built app in Chromium. The existing three-step appointment and service category filter are excluded from this feature count.

| # | New client workflow | Observed edge or acceptance probe | Refinement and resulting evidence |
|---|---|---|---|
| 1 | Expand service details | Service cards needed more decision context without a separate dead-end screen. | Native disclosure groups duration, representative formats, and derived provider count. Enter opened it and showed the primary-care count of one. |
| 2 | Search by clinician with language and format | Exact accessible label lookup initially timed out because the implicit labels included select content. Combining filters can return no matches. | Named selects explicitly; intersected trimmed, case-insensitive search with language/format. Browser found Elena, found no conflicting match, then cleared filters and verified focus. |
| 3 | Open clinician profiles | Provider detail and appointment selection can drift if separately copied. | Rendered profile format, language, and venues from the shared roster. Browser expanded Elena's profile, checked Garden Wing, then confirmed Elena remained selected in booking. |
| 4 | Compare two clinicians | A third selection can destabilize layout or hidden focus when closing. | Capped the comparison at two, enabled the next after removal, returned focus to the relevant toggle, then cleared the panel. All four behaviors verified in-browser. |
| 5 | Filter locations by access | A location CTA must never select a clinician absent from that setting. | Bound presets to the shared roster. Parking isolated Garden Wing and opening its sample schedule selected Elena at Garden Wing. |
| 6 | Choose across three example weeks | A relative weekday alone was ambiguous; alternate dates could disappear when returning from review. | Anchored sample dates in UTC when opening the dialog and retained week/venue on edit. Verified button flow; unit test covered year rollover and invalid weeks. |
| 7 | Download a calendar example | Export can expose clinic details or be mistaken for a reservation. | Generic transparent ICS, standard CRLF, UTC start/end, clear non-booking language, no clinician, service, or site setting. Test inspected saved bytes and the date boundary. |
| 8 | Use and download a visit checklist | Switching modes could discard boxes already checked; browser refresh must not retain them. | Separate per-mode in-memory progress, explicit download only. Browser checked an item, changed modes, recovered it, and read the downloaded completion mark. No storage writes. |
| 9 | Route through a first/return/video guide | Video routing and checklist should agree; a return option should not inherit an incompatible venue. | Shared guide presets set the example room and corresponding checklist. Browser checked video and Garden Wing return settings. |
| 10 | Search common visit questions | Inexact terminology like “privacy” missed a literal title; unmatched queries looked blank. | Added keyword aliases, no-match text, and clear recovery. Browser checked case/space normalization, no matches, and restoring all four entries. |

## Verification

- `npm test`: seven domain tests covering the baseline and visit desk.
- `npm run test:browser`: all ten loops above plus the original booking flow; 320px and 390px layouts; keyboard dismissal and focus; no-script fallback; no network or page storage writes during the demo.
- Set `DEMO_URL` to smoke-test a deployed version and `DEMO_SCREENSHOT` / `DEMO_PLANNER_SCREENSHOT` to capture actual browser output.

The identical Chromium suite also passed on the public Vercel release, including both downloaded artifacts, 320px and 390px layouts, and no-script fallback. The production alias returned HTTP 200. The public runner waits for the required interface instead of arbitrary network quiescence.

## Mobile and scheduling expansion

- **Sample schedule board:** Browse a public example week, filter venue, and pick a clinician/time card. The booking view opens using the exact displayed week, time, and location. Unit tests cover out-of-range weeks, UTC labels, and preventing the in-person-only clinician from appearing in video results.
- **Page-only visit pass:** After confirming a sample, open its pass. A change does not replace the previous pass until the walkthrough is confirmed. Clear offers explicit confirmation. Nothing is sent, reserved, or saved to device storage.
- **Phone usability:** The 320px/390px views have a persistent three-action strip with at least 44px targets, a compact visible navigation grid, single-column schedule at 320px, tighter hero spacing, and modal-safe viewport height. The bottom controls disappear while a dialog is active instead of intercepting touch. Keyboard focus moves to the visit-pass heading and to the appropriate action after clearing.

The browser suite checks both feature workflows, prior loops, real downloads, no JS fallback, no outgoing writes, and 320px/390px touch through the bottom strip, date selection, review, confirmation, and visit pass. The mobile layout captures are from real browser output.

## Expanded fictional content

- The care team now has six example profiles, including a Marathi-speaking clinician, a Gujarati-speaking visit host, and a Portuguese-speaking remote orientation host.
- The five simulated services include visit navigation and video orientation; their calendar examples use a distinct 15-minute duration. The sample schedule now includes Fridays.
- Birch Terrace illustrates level entry and companion seating. The four venue cards disclose their sample access features and hours without representing real facilities.
- Nine FAQ entries cover devices, language filters, companions, timezone, cost, privacy, booking, and accessible planning.
- Nine unit tests and Chromium probes cover new content routing, Friday sample times, 15-minute generic calendar output, search synonyms, 320px/390px phone layouts, prior workflows, and zero patient-data or network writes.

## Wayfinding and twelve post-content refinements

Try the [fictional floor model](https://dyvona-meridian-health.vercel.app/#wayfinding). This is a schematic of an invented studio, without actual facility dimensions or accessibility certification. It has no sensors, location use, clinical advice, or outgoing data.

| Pass | Review and change | Verified evidence |
|---|---|---|
| 1. Route integrity | Added four authored paths that share the same entrance, follow rectilinear branches, and end at four separate stops. | Unit fixture tests check endpoints and world bounds; each route has written steps. |
| 2. Real projection | Built depth-tested WebGL cuboids and a perspective floor, rather than moving a flat sketch. Framed the model more tightly on desktop with a conservative phone lens. | Chromium captures genuinely different canvas pixels after rotation, and visual review confirmed the scaled model fits its stage. |
| 3. Entry point | Added a clear route link on the fictional Courtyard card. | Browser checks navigation to `#wayfinding`, not a dead-end button or separate page. |
| 4. Labels | Synchronized the projected label with each selected stop. The first browser run caught selection highlighting one frame late. | Updated highlight synchronously; verified the active badge and aria-pressed state both match the text route. |
| 5. Keyboard | Added focus, yaw and tilt controls, bounded tilt, left/right buttons and reset. | Browser presses ArrowUp and verifies the pitch changes, then resets to the original yaw; units verify clamp and projection. |
| 6. Touch | Added horizontal pointer orbit without taking over normal vertical scrolling. Kept named buttons as alternatives. | 390px Chromium dispatches true touch start/move/end and checks yaw changes. Route tap works at 320px and 390px. |
| 7. Two representations | Kept the 3D and overhead modes synchronized to one chosen destination. | Browser switches to the overhead map, verifies the route endpoint, chooses Lift, and returns to the projected model without losing selection. |
| 8. Failure recovery | A hardware or context failure must not interrupt navigation. Shows overhead mode and keeps the chosen stop if the context is lost; the initialization fallback also accepts route selection. | Browser checks the no-WebGL preset, and simulates context loss where the engine exposes the test extension. |
| 9. No script / motion | Added a literal SVG floor and an initial written route in HTML; no scene animates independently of user input. | JavaScript-off browser sees the diagram and reception directions. Reduced-motion/no-WebGL preview reports no animation and can still use the Lift choice. |
| 10. Interaction cost | Deferred the 4,883-byte native renderer until the floor panel nears the viewport; buffered route geometry and drew one frame per pending update. | Tests confirm no high-cost module on initial landing and no additional drawing while idle. Device pixels are capped at 960×720. |
| 11. Narrow readability | Switched to stacked panels and only the active label plus Entry on narrow widths. All destination controls keep at least 44px tap targets. | 320px/390px touch and scroll-width regression; no horizontal page overflow, booking remains usable. |
| 12. Honest safety and continuity | Made schematic wording explicit, synced text and diagram, and preserved appointment, calendar, checklist, local pass, and content workflows. | 12 unit tests, desktop and 320px/390px Chromium, no new write methods or browser storage, only the deferred same-origin renderer GET after initial render. |

Run `npm test` and `npm run test:browser`. If testing on a CI machine with software-backed WebGL, set `DEMO_WEBGL_TEST=1` to exercise the genuine model, pixel comparison, keyboard, touch, and canvas fallback. Use `DEMO_MAP_SCREENSHOT` for a true browser capture.

## Product-led landing redesign

The live WebGL floor model, its waypoint buttons and text route now sit in the first hero rather than a later section. The direct `#wayfinding` link and Courtyard handoff still work. The homepage uses system sans-serif type, deep teal foreground, and restrained aqua surfaces. The clinic is explicitly fictional. No motion runs without interaction.

During visual review, the first 390px treatment placed part of the model behind the bottom dock. The final markup puts the headline and concise introduction first, the actual model next, and the secondary actions after it in reading order. Browser checks require the entire model stage to fit above the fixed dock on 320px and 390px views. The renderer is still requested only when its panel enters view; now that the model is a primary hero, this usually occurs on landing. Only one same-origin renderer GET is allowed and there are still no write operations or storage.

Regression covered 12 unit tests, the first-fold desktop/phone active WebGL canvas, real phone swipe, keyboard tilt, 3D-to-overhead fallback, disabled-WebGL and no-JavaScript modes, and the established booking, visit pass, schedule, directory, local downloads and privacy checks.
