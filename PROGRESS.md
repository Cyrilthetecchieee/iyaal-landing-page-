# IYAAL AI — Round 3: Typography and Motion Polish

Both agents (Antigravity, Copilot) read this first and update it last.
Rounds 1 and 2 are done. Improve the current code; do not restart. Brand logo, colour tokens, copy and sections stay as they are.

## Typography (replaces Anta)
- Headings: **Manrope** 600/700. Body and UI: **Inter** 400/500/600. Logo lettering: Lato 800 only.
- Remove Anta everywhere, including the font link and fallbacks. `body` must use `--font-sans` (it was set to the display font).
- H1: clamp(2.5rem, 6vw, 5rem), line-height 1.05, letter-spacing -0.035em.
- H2: clamp(2rem, 4vw, 3.25rem), line-height 1.12, letter-spacing -0.025em.
- H3: 1.25rem, line-height 1.3. Body: 1rem–1.125rem, line-height 1.65, max 65 characters per line.
- Sentence case. Tabular numbers for prices and metrics.

## Visual polish
- Spacing on an 8px scale. Section padding clamp(96px, 12vw, 160px).
- One radius set: 10px controls, 18px cards. One hairline border: rgba(244,243,248,0.08).
- Depth from surface tone and a 1px top highlight, not glow. Violet only for actions, active states and the Mark.
- Solid colour headings; violet for one key phrase. No gradient text.
- Align all section headers and grids to one 1200px container.

## Motion
- Easing: expo.out for entrances, power2.inOut for state changes. No bounce.
- Hero is one timeline (about 2s): Mark assembles → headline lines rise from a mask → subline → buttons.
- The Mark: soft studio lighting (three RoomEnvironment), satin material with clearcoat, violet rim light, soft contact shadow. Front view at rest still matches the logo PNG.
- Scroll-linked (scrub 1), so motion follows the hand: the Mark's travel between sections, Workspace opening, pipeline connector line.
- Desktop only: Workspace pins for about 1.5 screens and steps through the four tabs. Clicking a tab still works.
- Section headings reveal line by line. Cards use one quiet entrance; remove stacked or repeated effects that compete.
- Hover (desktop): cursor-following border light on cards, buttons shift at most 4px toward the pointer.
- Animate transform, opacity, clip-path only. Reduced motion: no movement or pinning. Content visible if JS fails.

## Tech and rules
- No build step, same CDN libraries. Pixel ratio max 1.75 (1.25 on phones). Pause rendering off-screen.
- One task per session, one agent at a time. Edit in place. No new files unless a task needs one.
- Do not add particles, blobs, custom cursor, preloader, marquees or invented content.
- Finish: update this file, reply in 3 lines at most.

## Tasks (do in this order)
- [x] P1 (Copilot): Typography and visual polish.
- [x] P2 (Antigravity): Mark lighting and material, hero timeline.
- [x] P3 (Antigravity): Scroll-linked story and pinned Workspace.
- [x] P4 (Copilot): Heading reveals, calmer card entrances, hover details, 360/768/1440px check.

## Handoff log (newest first: date, task, files changed, what is left)
2026-12-16, P4, index.html + css/styles.css + js/main.js, Round 3 complete.
2026-12-16, P3, js/motion.js + js/scene.js + js/main.js + css/styles.css + index.html, P4 remains.
2026-12-16, P2, js/scene.js + js/motion.js + css/styles.css, P3-P4 remain.
2026-12-16, P1, index.html + css/styles.css, P2-P4 remain.