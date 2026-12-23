# ORIGINAL PAGE STRUCTURE — `https://climantra.com/`

Complete section-by-section wireframe map of every original Climantra page and its mapping to our CMS Visual Page Builder section types.

---

## Global Chrome (Shared Across All Public Pages)
1. **Header (`<SiteHeader />`)**
   - Left: Brand Logo (`climantra-removebg-preview-150x150.png`)
   - Center: Dynamic Primary Menu (`HOME`, `ABOUT`, `EXPERTS`, `VOLUNTEERS`, `SERVICES`, `TRAININGS`, `CONTACT` + CMS-editable links)
   - Right: 5 Official Social Icons + Search Trigger + Mobile Hamburger Drawer
2. **Footer (`<SiteFooter />`)**
   - Deep Teal `#294145` with `Group-5784@2x.png` botanical overlay
   - Top strip: Transparent Logo + Tagline over divider
   - 4-Column Grid: Brand & Contact Info, Quick Links (CMS-managed), Why Choose Climantra, Live Newsletter Subscription Form
   - Bottom Copyright Bar

---

## 1. Homepage (`/`) — 14 Ordered Sections
1. `hero_banner` — 3-slide full-width Hero Carousel (`870px` desktop, dark overlay, Oswald H1, Poppins subtitle, pill CTA)
2. `services_grid` (pillar variant) — 3 Overlapping Core Pillar Cards (`-80px` overlap): Consultancy Services, Professional Training (PDF), Capacity Building & Career Development
3. `about_section` — **Our Vision**: 2-photo collage left + "Empowering Sustainability. Driving Impact." + CEO Sadia Sarwar avatar + WhatsApp hotline pill right
4. `cta` — **Our Latest Blogs** collaboration strip (`Planetflagship.com`)
5. `statistics` — **Time To Change** (dark `#101010` band): Heading + 4 key impact pillars/metrics left + 2-image collage right
6. `image_gallery` — **Community Engagement**: "Together For a More Sustainable Future" + 6-photo lightbox gallery
7. `services_grid` — **Our Consultancy Services**: 3 featured service cards + "View All Services" button
8. `cta` (dual program split) — **Join Our Volunteer Program** & **Join Our Internship Program** dark split cards with bullet highlights & official Google Form links
9. `vision_mission` — **Vision & Mission** (`#294145` deep teal band): "Love Nature, Save Nature, And Stay Close To Nature" + `sadia-mission.webp` portrait
10. `experts_grid` — **Meet Our Experts**: 4 featured experts from SQLite `experts` table + link to `/experts`
11. `text_image` — **Become a Volunteer**: Left 3-image community slider + right `#6EA343` green CTA card
12. `training_grid` — **Helping Hands (Upcoming Trainings & Events)**: 3 trainings from SQLite `trainings` table + "View All Events"
13. `testimonials` — **Experts Insights**: "Driven by Expertise. Committed to Sustainability." + expert testimonial cards from SQLite `testimonials`
14. `contact_form` + `video_section` — **Help Us Now / Do You Have Any Questions?** (dark CTA + 5-field database-backed contact form) & **Get Involved Today** (2 official Climantra YouTube embeds)
15. `blog_grid` — **Recent Posts & Updates**: Latest published articles from SQLite `blogs`

## 2. About (`/about`)
1. `hero_banner` (page banner) — "About Us" (`Home > About Us`)
2. `text_section` — Climantra training-first introduction paragraph
3. `about_section` — Our Vision + CEO + Hotline
4. `cta` — Planetflagship.com collaboration banner
5. `statistics` — Our Mission + 4 core focus metrics + 3 pillars
6. `image_gallery` — Community Engagement 6-photo gallery
7. `vision_mission` — Love Nature, Save Nature band
8. `volunteer_grid` — Meet Our Volunteers (4 featured)
9. `testimonials` — Expert Insights (3+ expert quotes)

## 3. Experts (`/experts`)
1. `hero_banner` (page banner) — "Experts" (`Home > Expert Lists`)
2. `experts_grid` — All 8 published experts from SQLite with photos, designations, locations, bios & LinkedIn links
3. `cta` — Volunteer & Internship split cards
4. `vision_mission` — Vision & Mission band

## 4. Volunteers (`/volunteers`)
1. `hero_banner` (page banner) — "Volunteers" (`Home > Volunteer Lists`)
2. `volunteer_grid` — All 7 published volunteers from SQLite with portraits & positions
3. `text_image` — Become a Volunteer green CTA
4. `cta` — Our Collaborated Partner strip

## 5. Services (`/services`)
1. `hero_banner` (page banner) — "Services" (`Home > Sustainability & Environmental Consultancy`)
2. `text_section` — End-to-end consultancy overview paragraph
3. `services_grid` — All 6 consultancy services from SQLite with bullet deliverables, images, categories & detail inquiry links
4. `cta` — Collaborated Partner / Consultation CTA

## 6. Trainings (`/trainings`)
1. `hero_banner` (page banner) — "Trainings & Events" (`Home > Event Lists`)
2. `training_grid` — All published Climantra trainings from SQLite with dates, locations, PDF brochure download & registration links
3. `text_image` — Become a Volunteer section
4. `cta` — Latest Blogs / Planetflagship strip

## 7. Contact (`/contact`)
1. `hero_banner` (page banner) — "Contact Us" (`Home > Let's Work Together`)
2. `custom_html` / Map block — Embedded Lahore, Pakistan Google Map
3. `contact_form` — "Touch With Us — How Can We Help?" with 3 green-badge info cards (Location, Email, Contact Numbers) + live 5-field Contact Form persisted to SQLite

## 8. Official Documents & Downloads (`/official-documents-downloads`)
1. `hero_banner` (page banner) — "Official Documents & Downloads"
2. `cta` — Climantra Professional Training Programme PDF brochure card with direct local download & preview

## 9. Blog Listing (`/blog`), Blog Details (`/blog/:slug` & `/hello-world`), Insights (`/insights`), Search (`/search`), & Custom 404 (`*`)
- **Blog Listing (`/blog`):** Search, category filter, tag filter, pagination, reading time, and article cards backed by SQLite `blogs`.
- **Blog Details (`/blog/:slug` & `/hello-world`):** Full sanitized rich-text article (*Environmental Education: From Knowledge to Responsible Action* + additional CMS-managed posts), metadata, author, tags, and related articles.
- **Insights (`/insights`):** Expert Insights & Thought Leadership combining SQLite `testimonials`, `experts`, official YouTube videos, and `blogs`.
- **Search (`/search`):** Unified live search across Pages, Services, Experts, Trainings, and Blogs via `/api/public/search`.
- **Custom 404:** Branded Climantra 404 page with navigation back to Home, Services, Trainings, and Search.
