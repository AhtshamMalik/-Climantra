# ORIGINAL WEBSITE AUDIT — `https://climantra.com/`

**Reference URL:** `https://climantra.com/`  
**Audit Date:** 2026-12-23  
**Audit Method:** Live browser rendering inspection (desktop & `390x844` mobile), computed CSS extraction (`post-17.css`, `post-55.css`, `post-57.css`, `post-109.css`), WordPress REST API (`/wp-json/wp/v2/pages`, `/posts`, `/media`), and HTML DOM audit.

---

## 1. Platform & Technical Overview
- **Original CMS:** WordPress with **Hello Elementor** (`3.5.2`), **Elementor** (`4.4.4`), **Pro Elements** (`4.4.0`), **ElementsKit Lite** (`4.6.0`), and **Primary Addon for Elementor** (`1.2`).
- **Robots & Sitemap:**
  - `/robots.txt` returns HTTP `200` (`Disallow: /wp-admin/`).
  - `/sitemap.xml`, `/sitemap_index.xml`, `/wp-sitemap.xml` all return HTTP `404`.
- **Console / Runtime Issues Observed on Original Site:**
  - `Uncaught SyntaxError: Cannot use import statement outside a module` at `wp-content/plugins/primary-addon-for-elementor/assets/js/Chart.min.js:1`.
  - Mobile (`390px`) header hamburger toggle overlaps the `-100px` hero margin boundary.
  - Several placeholder artifacts left in Elementor templates (`0+` stat counters, `0%` service progress bars, one leftover Manchester UK lorem-ipsum event card on `/trainings/`, and minor spelling variants such as `Constulancy`, `Voulenteer`, `Tarining`, `startegy`, `IESG`).

---

## 2. Discovered Publicly Accessible Pages

| # | Original URL | Page Title | HTTP Status | Recreated Route |
| --- | --- | --- | --- | --- |
| 1 | `https://climantra.com/` | Home – Climantra | 200 | `/` |
| 2 | `https://climantra.com/about/` | About – Climantra | 200 | `/about` |
| 3 | `https://climantra.com/experts/` | Experts – Climantra | 200 | `/experts` |
| 4 | `https://climantra.com/volunteers/` | Volunteers – Climantra | 200 | `/volunteers` |
| 5 | `https://climantra.com/services/` | Services – Climantra | 200 | `/services` |
| 6 | `https://climantra.com/trainings/` | Trainings – Climantra | 200 | `/trainings` |
| 7 | `https://climantra.com/contact/` | Contact – Climantra | 200 | `/contact` |
| 8 | `https://climantra.com/official-documents-downloads/` | Official Documents & Downloads – Climantra | 200 | `/official-documents-downloads` |
| 9 | `https://climantra.com/hello-world/` | Hello world! – Climantra | 200 | `/blog/environmental-education-from-knowledge-to-responsible-action` (plus `/hello-world` alias) |

**Non-existent paths on original site (HTTP 404):** `/blog/`, `/insights/`, `/privacy-policy/`, `/projects/`.  
*Note for recreation:* Per project requirements, dedicated `/blog`, `/blog/:slug`, `/insights`, `/search`, and custom `404` routes are also implemented in the Climantra design system and backed by the SQLite CMS, preserving all original content and routes.

---

## 3. Exact Design System & Computed Style Tokens

### Color Palette
| Token | Hex | Usage |
| --- | --- | --- |
| Primary / Brand Green | `#6EA343` | Buttons, two-tone heading highlights, circular icon badges, accents, volunteer CTA card |
| Secondary / Deep Teal | `#294145` | Headings, Vision & Mission band, Footer background, dark hover buttons |
| Body Text | `#666666` | Paragraphs, descriptions, list items |
| Dark Nav Link | `#0E0E0E` | Desktop header links (active green `#1EB131` / `#6EA343`) |
| Pure White | `#FFFFFF` | Card surfaces, hero text, header background |
| Soft Off-White | `#F9F9F9` | Form borders, light surface bands |
| Near-Black | `#101010` | "Time To Change" dark section & dark CTA overlays (`#101010AB`, `#10101099`) |
| Soft Mint Tint | `#F4F9F0` | Subtle green tint section backgrounds |
| Soft Ice Tint | `#EDF3F8` | Subtle light blue-gray accents |
| Footer Divider | `#F1F1F133` | Subtle semi-transparent divider in footer |

### Typography
- **Headings (`H1–H6`):** `Oswald`, weight `600`, `line-height: 1.22em`, `text-transform: capitalize`.
  - `H1`: `60px` desktop / `54px` tablet / `42px` mobile
  - `H2`: `42px` desktop / `36px` tablet / `30px` mobile
  - `H3`: `30px` desktop / `28px` tablet / `24px` mobile
  - `H4`: `22px` desktop / `21px` tablet / `18px` mobile
  - `H5`: `20px` desktop / `18px` tablet / `16px` mobile
  - `H6`: `18px` desktop / `17px` tablet / `15px` mobile
- **Body & UI:** `Poppins`, `15px`, weight `400`, `line-height: 1.5em`, color `#666666`.
- **Hero Lead / Quotes:** `Poppins`, `18px`, italic, `line-height: 1.4em`.
- **Buttons:** `Poppins`, weight `500`, `background: #6EA343`, `color: #FFFFFF`, `border-radius: 20px`, `padding: 12px 24px`, hover `#294145`.
- **Cards:** `border-radius: 15px–20px`, `box-shadow: 0px 0px 15px 0px rgba(204, 204, 204, 0.4)`.
- **Container Max-Width:** `1140px` (`1024px` tablet, fluid with safe padding on mobile).

---

## 4. Navigation, Social Links & Footer
- **Header Nav (7 links):** `HOME` (`/`), `ABOUT` (`/about`), `EXPERTS` (`/experts`), `VOLUNTEERS` (`/volunteers`), `SERVICES` (`/services`), `TRAININGS` (`/trainings`), `CONTACT` (`/contact`). (CMS also supports adding Blog / Insights / Documents items dynamically.)
- **Official Social Accounts:**
  - Facebook: `https://www.facebook.com/profile.php?id=61590826270392`
  - Instagram: `https://www.instagram.com/climan_tra`
  - LinkedIn: `https://www.linkedin.com/company/climanrta-private-limited`
  - WhatsApp: `https://wa.me/message/IJZZAS4LSOLAL1`
  - YouTube: `https://www.youtube.com/@Climantra`
- **Contact Details:**
  - Location: `Lahore, Pakistan`
  - Phone / Hotline: `+92 306 8638133` & `+92 3094790040`
  - Email: `info@climantra.com`
- **Footer Structure:** Deep teal `#294145` with subtle `Group-5784@2x.png` pattern overlay, top logo + tagline row, 4-column content grid (Brand/Social/Contact, Quick Links, Why Choose Climantra, Newsletter Subscribe), and bottom copyright bar.
