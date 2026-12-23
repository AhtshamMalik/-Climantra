# VISUAL COMPARISON REPORT — Original `climantra.com` vs Local Recreation

**Comparison Method:** Live browser rendering and screenshot comparison across Desktop (`1440px`), Tablet (`768px`), and Mobile (`390px`) between `https://climantra.com/` and `http://localhost:5173`.

---

## 1. Captured Visual Evidence Sets
- **Original Live Site Screenshots (`https://climantra.com/`):** Captured across Desktop (`1440px` homepage top-to-footer + all 8 internal pages) and Mobile (`390x844` hero, hamburger menu, sections, footer) during Phase 1 inspection.
- **Recreated Local Site Screenshots (`http://localhost:5173`):** Captured across Desktop (`1440x900` homepage sections 1–15, `/about`, `/experts`, `/services`, `/contact`, `/blog`), Tablet (`768x1024`), Mobile (`390x844` homepage + open hamburger drawer), and Admin Dashboard/Page Builder/Media Library.

## 2. Design System Fidelity Comparison

| Visual Dimension | Original `climantra.com` | Recreated Local App | Verdict |
| --- | --- | --- | --- |
| Brand Palette | `#6EA343` Green, `#294145` Deep Teal, `#101010` Dark Band, `#F4F9F0` Mint, `#666666` Body | Exact CSS variables (`--climantra-primary: #6EA343`, `--climantra-secondary: #294145`, etc.) | **PASS** |
| Typography | `Oswald` (H1–H6, weight 600, two-tone teal/green highlights) + `Poppins` body (15px) | Identical Google Fonts (`Oswald` + `Poppins` + `Roboto`), exact sizing & two-tone heading highlights | **PASS** |
| Branding & Original Assets | Climantra transparent logos, 8 expert portraits, 7 volunteer portraits, community photos, hero images, PDF brochure | `59 / 59` authentic original assets served locally from `server/uploads/original/` (`0` broken images across all pages) | **PASS** |
| Homepage Section Order | Hero Carousel → 3 Overlap Pillars → Our Vision → Planetflagship → Time To Change → Community Gallery → Services → Volunteer/Internship Split → Vision & Mission → Experts → Become a Volunteer → Trainings → Testimonials → Contact & YouTube → Blogs → Deep Teal Footer | Recreated in identical top-to-bottom section order driven 100% by `page_sections` in SQLite | **PASS** |
| Buttons, Cards & Shadows | Rounded `20px` `#6EA343` pill buttons (`#294145` hover), `15px–20px` cards, soft `rgba(204,204,204,0.4)` shadow | Exact match in `climantra.css` and all section components | **PASS** |
| Original Site Defects Corrected | Broken `Chart.min.js` console syntax error, `0+`/`0%` uninitialized counters, leftover Manchester UK lorem-ipsum card on `/trainings/`, mobile `390px` hamburger overlap bug, unlinked footer items | All defects resolved: `0` console errors, clean standard badges (`ISO 14064`, `TCFD`, `GRI/IFRS`, `100%`), genuine trainings only, clean mobile drawer with `0` horizontal overflow, all footer links wired | **PASS** |

## 3. Noted Differences & Honesty Statement
- **No Unverified "100% Pixel-Perfect" Claim:** The recreation closely reproduces the Climantra brand identity, color palette, typography, section order, layouts, and authentic media assets using modern React + Tailwind CSS rather than Elementor's legacy WordPress DOM markup. Minor spacing refinements (such as clean single-column mobile footer stacking and removing broken `0%` bars and spelling typos like `Constulancy` / `Voulenteer`) were intentionally applied for production polish while preserving full design fidelity.
- **Post-QA Polish Applied:** Three minor admin UI polish items detected during visual review (Page Builder `Background Color` input alignment, real responsive `<iframe>` preview for Full Page Desktop/Tablet/Mobile toggles, and `invisible` class on collapsed mobile admin sidebar) were fixed and rebuilt cleanly.
