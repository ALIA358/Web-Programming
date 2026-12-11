# HopeShelter Care — Modular Frontend Architecture

This bundle organizes the **HopeShelter Care** (`CareNest`) frontend into modular **HTML + CSS (Grid & Animations) + ES Module JavaScript** with English comments.

## Folder Structure
- `index.html`: Main landing dashboard mounting the navigation drawer, topbar, synchronized hero showcase (`syncShowcase.js`), marquee strip (`marqueeStrip.js`), 4-module bento grid (`moduleGrid.js`), shelter/safety showcase (`shelterShowcase.js`), profile modal (`profile.js`), and footer (`siteFooter.js`).
- `modules/child-welfare.html`: Child welfare & resident management workspace.
- `modules/inventory.html`: Inventory & stock management workspace with low-threshold tracking.
- `modules/donation.html`: Donations & contribution ledger workspace.
- `modules/staff.html`: Staff & duty roster workspace backed by `api/staff.php` (`staff.js`).
- `modules/help.html` & `modules/contact.html`: Shelter policies, query help, and contact/inquiry pages.
- `css/theme.css`: Design tokens, CSS Grid/bento layouts, keyframe animations (`anim-ken-burns`, `anim-pan-slow`, `sync-word-swap`, `hero-copy-swap`, marquee scroll), and card/modal styles.
- `js/components/topbar.js`: Reusable top header bar component (`renderTopbar`).
- `js/components/siteDrawer.js`: Collapsible navigation drawer/sidebar, active route detection, help/logout footer, and path-aware links (`isModuleSubpage`, `getAuthApiUrl`).
- `js/components/profile.js`: Active user profile management (`localStorage` key `carenest_active_user`), avatar preview/removal (`FileReader`), header/modal UI syncing, and logout/storage events.
- `js/components/syncShowcase.js`: Synchronized hero showcase cycling focus words, summaries, checklist bullets, and animated media slides (`initSyncShowcase`).
- `js/components/marqueeStrip.js`: Looping highlight strip component (`renderMarqueeStrip`).
- `js/components/moduleGrid.js`: Core 4-module bento grid rendering (`renderModuleGrid`) and live search/filter (`filterModuleGrid`).
- `js/components/shelterShowcase.js`: Photo gallery, daily routine/environment overview, and safety cards (`renderShelterShowcase`).
- `js/components/siteFooter.js`: 3-column footer with path-aware module/help/contact links (`getFooterPaths`, `renderSiteFooter`).
- `js/utils/helpers.js`: Shared helper functions (`escapeHtml`, `escapeText`, `decodeEntities`, `bindTableSearch`, `getStockStatus`).

## Connecting PHP & Backend Endpoints
1. Keep `name="..."` attributes and JSON payload keys aligned with your `$_POST` / JSON inputs and database columns.
2. Keep path-aware helpers (`isModuleSubpage`, `getFooterPaths`, `getAuthApiUrl`) intact so links and `../api/*.php` endpoints resolve properly from both root (`index.html`) and `modules/*.html` pages.
3. Escape dynamic strings with `escapeHtml` / `escapeText` before inserting into `innerHTML` to prevent XSS.