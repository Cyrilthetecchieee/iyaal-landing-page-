# IYAAL — Website Logo & Brand Asset Package

## Folder Structure
- `svg/` — Scalable vector graphics (transparent backgrounds) for dark mode, light mode, monochrome, horizontal lockup, stacked lockup, icon mark, and wordmark.
- `png/` — High-resolution transparent PNG exports (`64px` to `1024px` icons; `1x`, `2x`, `3x` retina lockups).
- `favicons/` — Complete browser & mobile icon set (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, Android Chrome icons, and `site.webmanifest`).
- `social/` — Open Graph link preview banners (`1200x630`) and square profile avatars (`800x800`) in dark and light themes.
- `css/` — Brand hex color variables (`iyaal-brand-tokens.css`).

## HTML `<head>` Integration
```html
<link rel="icon" type="image/svg+xml" href="/favicons/favicon.svg" />
<link rel="icon" type="image/x-icon" href="/favicons/favicon.ico" />
<link rel="apple-touch-icon" sizes="180x180" href="/favicons/apple-touch-icon.png" />
<link rel="manifest" href="/favicons/site.webmanifest" />
<meta property="og:image" content="/social/iyaal-og-image-dark-1200x630.png" />
```
