# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A static single-page website for **Kumako Aroma Salon**, a Japanese aromatherapy salon in Tokyo. The site is written entirely in Japanese with some English section labels.

**Three files, no build system:**
- `index.html` — full page structure
- `style.css` — all styles
- `script.js` — all client-side logic

## Development

There is no build step, package manager, or local server required. Open `index.html` directly in a browser to preview. All dependencies (Google Fonts) are loaded via CDN.

## Architecture

### CSS Design System

All design tokens are CSS custom properties in `:root` at the top of `style.css`:
- **Color palette**: `--color-primary` (warm brown `#8b7355`), `--color-accent` (gold `#c9a87c`), `--color-sage`, `--color-lavender`, `--color-cream`, `--color-warm-white`, `--color-text`, `--color-text-light`, `--color-border`
- **Typography**: `--font-serif` (Noto Serif JP), `--font-sans` (Noto Sans JP), `--font-en` (Cormorant Garamond)
- **Layout**: `--max-w: 1100px`, `--section-py: 96px`, `--radius: 12px`, `--shadow`, `--shadow-lg`, `--transition`

CSS class naming follows BEM-like conventions: `.block__element` and `.block--modifier` (e.g., `.service-card__btn`, `.service-card--featured`).

Responsive breakpoints: `900px` (tablet: stack grids, mobile nav) and `600px` (mobile: single-column everything).

### JavaScript Patterns

`script.js` uses no frameworks. Key patterns:
- **Header scroll effect**: adds `.scrolled` class to `#header` when `scrollY > 60`, which changes logo color, background, and nav link colors
- **Scroll reveal**: `IntersectionObserver` adds `.reveal` + staggered delay classes (`.reveal--delay-1/2`) to cards and content blocks; triggers `.visible` on entry
- **Active nav highlighting**: a second `IntersectionObserver` on `section[id]` elements updates nav link colors via `link.style.color`
- **Form validation**: `validators` object maps field names to validator functions that return error strings; `showError()` sets `.error` class and populates `#${id}Error` spans; submission is **simulated** with a 800ms `setTimeout` — there is no backend
- **BGM player**: detects presence of `<source>` inside `#bgmAudio`; if absent, adds `.no-audio` class to show a disabled state

### Placeholder Content

Two areas are intentionally incomplete and need real content when deploying:
1. **Google Map** — `access__map-placeholder` div with text "Googleマップ埋め込み予定エリア" should be replaced with an `<iframe>` embed
2. **BGM audio** — `bgmAudio` element has no `<source>`; add `<source src="bgm.mp3" type="audio/mpeg" />` with an actual audio file (see comment in HTML for free sources)

Images throughout the site are replaced by emoji + CSS gradients (no `<img>` tags for content). The about section uses `.about__image-placeholder` and the hero uses a CSS gradient background.
