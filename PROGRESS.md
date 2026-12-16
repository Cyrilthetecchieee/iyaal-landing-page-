# IYAAL AI — Rebrand & Motion: Progress and Handoff

Both agents (Antigravity, Copilot) read this first and update it last.
Round 1 (A1–A3, C1–C4) is done. This is round 2. Read the current code before editing; extend it, do not restart.

## Brand assets (added by the owner)
Put the package at `assets/brand/` with its subfolders (svg, png, favicons, social, css).
Do not redraw, recolour or approximate the logo. Source of truth: `assets/brand/svg/iyaal-icon-dark-theme.svg`.

- The mark: 4 cardinal chevrons + 4 diagonal arms (2 blades each), hollow centre. No centre gem, no octahedron, no circle behind it.
- The logo SVGs with lettering use live `<text>` in Lato, so they change font when loaded as images. Do not use them in the page. Use the icon SVG plus HTML text "IYAAL AI" (Lato 800, letter-spacing about 0.16em). Load Lato 800 for this only.
- Use relative paths. In `site.webmanifest`, change icon paths to `android-chrome-192x192.png` and `android-chrome-512x512.png`.
- `og:image` needs the full production URL; leave a TODO until the domain is known.

## Colour tokens
| Token | Value |
|---|---|
| --bg-canvas | #141417 |
| --surface-elevated | #18181B |
| --accent-primary | #8A5CF3 |
| --accent-hover | #7C3AED |
| --accent-secondary | #B9A0FA |
| --text-primary | #F4F3F8 |

Replace every old violet, including hard-coded hex, rgba(139, 92, 246, …), `--cta-gradient` and `--headline-gradient`. Keep Anta (headings) and Inter (body). Dark theme only. Keep all copy and sections.

## The 3D Mark (replaces the old "Core")
- Build from the exact SVG polygons with THREE.ExtrudeGeometry. Coordinates: x = svgX − 115, y = 115 − svgY (the mark's local space, ignoring the outer translate).
- 12 moving pieces: 4 chevrons and 8 blades. Each blade is its white polygon plus violet polygon moving together. The light violet triangles are flat faces just above the violet front.
- Arms: NE is as written in the SVG; SE, SW, NW are rotations of −90°, −180°, −270° around z.
- Shallow depth and small bevel so the gaps stay open. White pieces matte #F4F3F8, violet pieces #8A5CF3.
- **Acceptance check:** facing the camera, at rest, it must look identical to `png/iyaal-icon-dark-1024px.png`.
- Assembly (1.4s): pieces start pushed outward along their own axis; inner blades land first, then outer blades, then chevrons.
- Idle: gentle sway within ±15° and pointer lean. No full spins.
- Scroll: Hero assembled. Workspace opens outward and the arm for the active tab lights (chat NE, agents SE, research SW, MCP NW). Features drifts aside and dims. Pricing/Help hidden and paused. Final CTA reassembles.
- Reduced motion or no WebGL: show the static SVG mark.

## Composition motion ("every column assembles")
Idea taken from the logo: parts travel in along straight and 45° paths and lock into place.
- One system in `js/motion.js`, driven by `data-compose="left|right|up|diag|draw|count"` and `data-compose-order`.
- Stages per block: frame/border draws → container settles → content arrives (icon, title, text, action).
- Timing 0.7–1.1s, stagger 60–90ms, ease-out, no bounce. Plays once on entry; a block finishes within 1.6s.
- Animate transform, opacity, clip-path, stroke-dashoffset only. No layout shift.
- Content must be visible if JS fails. Reduced motion: no movement.
- Phones: one upward direction, shorter distance, no tilt or pinning.

| Area | Composition |
|---|---|
| Nav | Logo pieces assemble (2D SVG, 0.9s), links follow. Small assemble replay on logo hover. |
| Hero | Badge, two headline lines, subline, buttons, timed with the 3D assembly. |
| Capability strip | Items slide in alternately from left and right. |
| Workspace | Sidebar from left, main from below, inspector from right. Lists and metric cards build in order. Tab change recomposes the panel. |
| Features (bento) | Each card draws its border, enters from its grid side, then its contents build. |
| Pipeline (3 steps) | A connector line draws across; each step locks in as the line reaches it. |
| Resources | Columns enter diagonally in sequence. |
| Pricing | Columns rise, middle first; prices roll; feature rows tick in. |
| Help (FAQ) | Rows slide in; open/close is smooth. |
| Final CTA | Heading and buttons converge as the Mark reassembles. |
| Footer | Columns build left to right. |
| Modal | Panel composes from its edges. Keep focus trap and focus restore. |

Do not add: particles, blobs, custom cursor, preloader, sound, typewriter, marquees, emoji, new sections, invented stats or testimonials.

## Tech
No build step. three@0.170.0, gsap@3.12.5 + ScrollTrigger, lenis@1.1.18 from cdn.jsdelivr.net.
Preview with VS Code Live Server. Pixel ratio max 1.75 (1.25 on phones). Pause rendering when hidden or off-screen.

## Token rules
- One task per session, one agent at a time. Read only what the task needs.
- Edit in place. Never rewrite a whole file.
- No tests, browser agent, screenshots, plans or report files. The owner checks in the browser.
- Do not install packages.
- Finish: update this file, then reply in 3 lines at most.

## Tasks (do in this order)
- [x] 1. **R1 (Copilot):** Rebrand. Tokens, favicons, manifest, meta tags, nav/footer/modal logo, remove old mark SVGs.
- [x] 2. **R2 (Antigravity):** Replace the Core in `js/scene.js` with the 3D Mark, assembly and fallback.
- [x] 3. **R3 (Antigravity):** Reconnect the scroll story and workspace tabs to the 12 pieces.
- [x] 4. **R4 (Antigravity):** Build the `data-compose` system; apply to nav and hero. Remove the older reveal code it replaces.
- [x] 5. **R5 (Copilot):** Apply compositions to capability strip, workspace, features, pipeline.
- [x] 6. **R6 (Copilot):** Apply to resources, pricing, help, final CTA, footer, modal.
- [x] 7. **R7 (Copilot):** Check 360px, 768px, 1440px layouts and reduced motion in code; fix problems.

## Handoff log (newest first: date, task, files changed, what is left)
2026-12-16, R7, css/styles.css, Round 2 complete.
2026-12-16, R6, index.html + css/styles.css + js/motion.js, R7 remains.
2026-12-16, R5, index.html + css/styles.css + js/motion.js, R6-R7 remain.
2026-12-16, R4, index.html + css/styles.css + js/main.js + js/motion.js, R5-R7 remain.
2026-12-16, R3, js/scene.js + js/motion.js, R4-R7 remain.
2026-12-16, R2, js/scene.js + index.html + css/styles.css, R3-R7 remain.
2026-12-16, R1, index.html + css/styles.css + assets/favicons/site.webmanifest, R2-R7 remain.