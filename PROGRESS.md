# IYAAL AI — Round 4: Responsive, Hosting Theme, Detail

Both agents (Antigravity, Copilot) read this first and update it last.
Rounds 1–3 are in place. Improve the current code; do not restart.

## What the product is
IYAAL hosts open-source services for customers and charges for it. The site should say and show this.

## Keep
- Logo from assets/brand (never redrawn). The floating 3D Mark and its movement: the owner likes it.
- Colours: #141417 canvas, #18181B surface, #8A5CF3 accent, #F4F3F8 text.
- Fonts: Manrope headings, Inter body, Lato for logo lettering. One monospace (JetBrains Mono) for server details only.

## Responsive rules (every section, every column)
- Must work at 320, 360, 390, 768, 1024, 1440 and 1920px, plus phone landscape. No sideways page scroll.
- Grids: repeat(auto-fit, minmax(min(100%, 280px), 1fr)). Grid and flex children get min-width: 0.
- No fixed widths or heights on content. Use clamp() for type and spacing. Replace the old --p viewport scaling if it is still there.
- Workspace: 3 columns ≥1100px, 2 at 768–1099px, 1 below. Tabs scroll sideways inside their own row.
- Bento, pricing, footer: stack cleanly; no half-empty rows.
- Code and tables scroll inside their own box. Touch targets at least 44px. Modal fits and scrolls on short screens.
- Phones: Mark is smaller, never covers text or buttons, no pinning or hover-only content.

## Mark detailing
- Crisper bevels with a thin light edge; soft inner shading between blade layers.
- A violet light pulse travels from the centre out along the four arms, slowly (every 4–6s).
- In the hosting sections, four thin lines connect the arms to service nodes; a small dot moves along the active line.
- Centre stays hollow. Front view still matches the logo PNG. Reduced motion: no pulse or dots.

## Server elements (a few, each with a job)
1. **Services** section: catalog cards (name, short description, category, status dot, Deploy button), with category filter and search. This is the one allowed new section.
2. **Deploy demo** (replaces the Workspace chat mock): pick a service, region and size; a short log plays and ends in "Running".
3. **How it works** (existing pipeline): a diagram of request → gateway → container → database → backup.
4. **Cost estimator** inside Pricing: size and hours sliders with a live total.
- Nowhere else. No fake racks as wallpaper, no matrix text, no blinking lights everywhere.

## Honest content
- Service names, regions, sizes and prices live in js/data.js, marked TODO for the owner.
- Label demos "Demo" or "Sample". No invented uptime, customer counts, certifications or testimonials.
- Front end only: no real sign-up, billing or deployment yet. Buttons must not claim otherwise.
- Update nav (add Services) and rewrite only the copy that no longer fits a hosting product.

## Tech and rules
- No build step. Pixel ratio max 1.75 (1.25 on phones). Pause rendering off-screen. Keyboard accessible.
- One task per session, one agent at a time. Edit in place.
- Finish: update this file, reply in 3 lines at most.

## Tasks (do in this order)
- [x] S1 (Antigravity): Responsive fix for all existing sections. Use the browser to check each listed width.
- [x] S2 (Copilot): js/data.js, Services section with filter and search, nav and copy.
- [x] S3 (Copilot): Deploy demo, request diagram, cost estimator.
- [x] S4 (Antigravity): Mark detailing and connection lines.
- [x] S5 (Antigravity): Check every width again, including new sections, and fix.

## Handoff log (newest first: date, task, files changed, what is left)
2026-12-16, S5, css/styles.css + js/scene.js + js/motion.js, All Round 4 tasks (S1-S5) complete.
2026-12-16, S4, js/scene.js + js/motion.js + js/main.js + css/styles.css, S5 remains.
2026-12-16, S3, index.html + css/styles.css + js/main.js + js/data.js, S4-S5 remain.
2026-12-16, S2, js/data.js + js/main.js + css/styles.css + index.html, S3-S5 remain.
2026-12-16, S1, css/styles.css + js/scene.js + js/motion.js, S2-S5 remain.