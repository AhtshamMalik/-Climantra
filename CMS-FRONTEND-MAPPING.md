# CMS-TO-FRONTEND MAPPING — Climantra Dynamic CMS

**Verification Status:** PASS  
Every editable database field in SQLite is wired directly to a live React public frontend component via `/api/public/*`. Zero editable copy, branding, navigation, or media is hardcoded in React.

---

| SQLite Table & Fields | Admin CMS Module | Public API Endpoint | Public Frontend Component | Verified Behavior | Status |
| --- | --- | --- | --- | --- | --- |
| `site_settings` (`branding`) | Website Settings → Branding | `GET /api/public/bootstrap` | `SiteContext.jsx`, `SiteHeader.jsx` | Updating logos, favicon, colors, or fonts updates CSS custom properties & header live | PASS |
| `site_settings` (`header`) | Website Settings → Header | `GET /api/public/bootstrap` | `SiteHeader.jsx` | Background color, sticky mode, social icons, search bar, optional CTA toggle | PASS |
| `site_settings` (`footer`) | Website Settings → Footer | `GET /api/public/bootstrap` | `SiteFooter.jsx` | Footer logo, botanical bg, tagline, description, Why Choose items, copyright | PASS |
| `site_settings` (`contact`) | Website Settings → Contact | `GET /api/public/bootstrap` | `SiteHeader.jsx`, `SiteFooter.jsx`, `ContactFormSection`, `PublicLayout.jsx` | Email, phones, address, Google Map URL, WhatsApp FAB, 5 social links | PASS |
| `site_settings` (`design`) | Website Settings → Design | `GET /api/public/bootstrap` | `SiteContext.jsx` (`:root` CSS tokens) | Updates `--climantra-primary`, `--climantra-secondary`, `--climantra-container`, `--climantra-btn-radius` | PASS |
| `menus` & `menu_items` | Menus Manager | `GET /api/public/bootstrap` | `SiteHeader.jsx`, `SiteFooter.jsx` | Nested dropdown items, external links, ordering, visibility | PASS |
| `pages` (`title`, `slug`, `status`, SEO fields) | Pages & SEO Manager | `GET /api/public/pages/:slug` | `DynamicCmsPage.jsx`, `useDocumentMeta.js`, Express SSR meta injector, `/sitemap.xml` | Published pages render publicly; Draft pages return 404 unless authorized `previewToken` is supplied | PASS |
| `page_sections` (`section_type`, `title`, `subtitle`, `description`, `config_json`, `is_visible`, `display_order`) | Visual Page Builder | `GET /api/public/pages/:slug` | `SectionRenderer.jsx` (19 section types) | Editing headings/text/buttons/images, toggling visibility, or drag-reordering immediately updates public page order & UI | PASS |
| `media` (`id`, `url`, `alt_text`, `description`) | Media Library | `/uploads/*` + FK joins | All image & PDF components | In-place file replacement preserves `media.id` and propagates URL updates across sections & settings | PASS |
| `services` | Services CRUD | `GET /api/public/services` | `ServicesGridSection` (`/`, `/services`) | Order, category badge, deliverables bullets, featured image, status | PASS |
| `experts` | Experts CRUD | `GET /api/public/experts` | `ExpertsGridSection` (`/`, `/experts`) | Featured toggle, portraits, designations, location, bio modal, LinkedIn | PASS |
| `volunteers` | Volunteers CRUD | `GET /api/public/volunteers` | `VolunteerGridSection` (`/about`, `/volunteers`) | Featured toggle, portraits, positions, descriptions | PASS |
| `trainings` | Trainings CRUD | `GET /api/public/trainings` | `TrainingGridSection` (`/`, `/trainings`) | Schedule, location, featured image, registration URL, PDF brochure link | PASS |
| `blogs`, `blog_categories`, `blog_tags` | Blogs & Categories CRUD | `GET /api/public/blogs`, `/blogs/:slug` | `BlogGridSection`, `BlogDetailPage.jsx` | Search, category/tag filter, sanitized rich-text HTML, legacy `/hello-world` support | PASS |
| `testimonials` | Testimonials CRUD | `GET /api/public/testimonials` | `TestimonialsSection` (`/`, `/about`, `/insights`) | Advisor quotes, portraits, star ratings, display order | PASS |
| `contact_submissions` | Contact Inquiries | `POST /api/public/contact` | `ContactFormSection` (`/`, `/contact`) | Validated form persists directly to SQLite, triggers unread badge & CSV export | PASS |
| `newsletter_subscribers` | Newsletter Manager | `POST /api/public/newsletter` | `SiteFooter.jsx`, `NewsletterSection` | Validated email persists to SQLite with deduplication & CSV export | PASS |
