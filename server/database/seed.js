import fs from 'node:fs';
import path from 'node:path';
import { UPLOAD_ORIGINAL_DIR } from '../config/env.js';
import { queryGet, runTransaction } from './connection.js';
import { runMigrations } from './migrate.js';
import { ORIGINAL_BLOG_HTML } from './seedData/originalBlog.js';

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
};

function classifyAssetFolder(filename) {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.pdf')) return 'documents';
  if (lower.includes('logo') || lower.includes('climantra-removebg') || lower.includes('group-5784') || lower.includes('bg-shape')) {
    return 'branding';
  }
  if (
    ['webp.webp', 'rashid-rafique.webp', 'umer-sidique.webp', 'sadaf-sarwar.webp', 'sadaf-arshad.webp', 'saif-farooqi.webp', 'adul-rehman.webp', 'dr-farooq.webp', 'sadia-ceo.webp', 'sadia-sarwar-1.jpg'].includes(lower)
  ) {
    return 'experts';
  }
  if (
    ['aima-asim.webp', 'saba-sarwar.webp', 'junaid.webp', 'junaid-1.webp', 'sohail-ahmad.webp', 'asif.webp', 'asim-javed.webp', 'sanaullah.webp'].includes(lower)
  ) {
    return 'volunteers';
  }
  if (
    ['sadia-1.webp', 'sadia.webp', 'sadia-mission.webp', 'climantra-tree-1.webp', 'climantra-tree.webp', 'sadaf-plantation.webp', 'awareness.webp', 'climantra-plant.webp'].includes(lower)
  ) {
    return 'community';
  }
  return 'heroes';
}

function niceAltFromFilename(filename) {
  const base = path.parse(filename).name;
  const custom = {
    'climantra-removebg-preview-150x150': 'Climantra Official Logo',
    'climantra-removebg-preview': 'Climantra Brand Logo',
    'cropped-climantra-removebg-preview': 'Climantra Icon',
    'webp': 'Sadia Sarwar — CEO & Founder, Climantra',
    'rashid-rafique': 'Dr. Rashid Rafique — Strategic Advisor',
    'umer-sidique': 'Umer Siddique — HSE Manager & Advisor',
    'sadaf-sarwar': 'Sadaf Sarwar — Business Development Manager',
    'sadaf-arshad': 'Sadia Arshad — Legal & Policy Expert',
    'saif-farooqi': 'Chauhdry Saif Farooqi — HSEQ Expert',
    'adul-rehman': 'Abdul Rehman — Senior Environmental Consultant',
    'dr-farooq': 'Dr. Muhammad Farooq — Ex-Director PNAC',
    'aima-asim': 'Aima Asim Khan — Climantra Volunteer',
    'saba-sarwar': 'Saba Sarwar — Climantra Volunteer',
    'junaid': 'Muhammad Junaid — Climantra Volunteer',
    'sohail-ahmad': 'Sohail Ahmad — Climantra Volunteer',
    'asif': 'Muhammad Asif — Climantra Volunteer',
    'asim-javed': 'Asim Javeed — Climantra Volunteer',
    'sanaullah': 'Sana Ullah Farooqi — Climantra Volunteer',
    'sadia-1': 'Climantra Community Sustainability Initiative',
    'sadia-ceo': 'Sadia Sarwar — CEO Climantra',
    'sadia-mission': 'Climantra Vision and Mission Leadership',
    'climantra-tree-1': 'Climantra Tree Plantation Drive',
    'sadaf-plantation': 'Climantra Plantation Campaign',
    'awareness': 'Climantra Environmental Awareness Session',
    'climantra-plant': 'Climantra Green Community Action',
    'Climantra-Professional-Training-Programe_compressed': 'Climantra Professional Training Programme Brochure (PDF)',
  };
  return custom[base] || `Climantra — ${base.replace(/[-_]+/g, ' ')}`;
}

const PERMISSIONS_LIST = [
  ['dashboard:read', 'dashboard', 'View dashboard statistics and analytics'],
  ['pages:read', 'pages', 'View CMS pages'],
  ['pages:write', 'pages', 'Create, edit, duplicate, publish pages'],
  ['pages:delete', 'pages', 'Delete pages'],
  ['sections:write', 'sections', 'Manage page builder sections'],
  ['media:read', 'media', 'Browse media library'],
  ['media:write', 'media', 'Upload, edit, replace media'],
  ['media:delete', 'media', 'Delete unused media'],
  ['services:write', 'services', 'Manage services'],
  ['experts:write', 'experts', 'Manage experts'],
  ['volunteers:write', 'volunteers', 'Manage volunteers'],
  ['trainings:write', 'trainings', 'Manage trainings'],
  ['blogs:write', 'blogs', 'Manage blog posts, categories, tags'],
  ['testimonials:write', 'testimonials', 'Manage testimonials'],
  ['menus:write', 'menus', 'Manage navigation menus'],
  ['contacts:read', 'contacts', 'View and export contact inquiries'],
  ['contacts:write', 'contacts', 'Update and delete contact inquiries'],
  ['newsletter:read', 'newsletter', 'View and export newsletter subscribers'],
  ['newsletter:write', 'newsletter', 'Manage newsletter subscribers'],
  ['seo:write', 'seo', 'Manage SEO metadata'],
  ['settings:write', 'settings', 'Modify global website settings'],
  ['users:manage', 'users', 'Manage admin users and roles'],
  ['logs:read', 'logs', 'View admin activity logs'],
];

export async function seedDatabase() {
  await runMigrations();

  await runTransaction(async (tx) => {
    // 1. Roles & Permissions
    const rolesDef = [
      ['SUPER_ADMIN', 'Full system control including users, roles, and global settings'],
      ['ADMIN', 'Manage website content, pages, page builder, media, menus, and inquiries'],
      ['EDITOR', 'Create and edit assigned content (pages, blogs, services, experts, volunteers, trainings, testimonials)'],
    ];
    for (const [name, description] of rolesDef) {
      await tx.run(`INSERT OR IGNORE INTO roles (name, description) VALUES (?, ?)`, name, description);
    }

    for (const [code, module, description] of PERMISSIONS_LIST) {
      await tx.run(`INSERT OR IGNORE INTO permissions (code, module, description) VALUES (?, ?, ?)`, code, module, description);
    }

    const roleRows = Object.fromEntries((await tx.all(`SELECT id, name FROM roles`)).map((r) => [r.name, r.id]));
    const permRows = Object.fromEntries((await tx.all(`SELECT id, code FROM permissions`)).map((p) => [p.code, p.id]));

    const superPerms = Object.keys(permRows);
    const adminPerms = superPerms.filter((p) => p !== 'users:manage');
    const editorPerms = [
      'dashboard:read',
      'pages:read',
      'pages:write',
      'sections:write',
      'media:read',
      'media:write',
      'services:write',
      'experts:write',
      'volunteers:write',
      'trainings:write',
      'blogs:write',
      'testimonials:write',
      'seo:write',
    ];

    const assignPerms = async (roleName, codes) => {
      const rId = roleRows[roleName];
      for (const code of codes) {
        if (permRows[code]) {
          await tx.run(`INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)`, rId, permRows[code]);
        }
      }
    };
    await assignPerms('SUPER_ADMIN', superPerms);
    await assignPerms('ADMIN', adminPerms);
    await assignPerms('EDITOR', editorPerms);

    // 2. Register all downloaded original assets in `media` table
    const mediaByFilename = {};
    if (fs.existsSync(UPLOAD_ORIGINAL_DIR)) {
      const files = fs.readdirSync(UPLOAD_ORIGINAL_DIR).sort();
      for (const filename of files) {
        const ext = path.extname(filename).toLowerCase();
        const mime = MIME_MAP[ext];
        if (!mime) continue;
        const fullPath = path.join(UPLOAD_ORIGINAL_DIR, filename);
        const stat = fs.statSync(fullPath);
        const storedFilename = `original/${filename}`;
        const url = `/uploads/original/${filename}`;
        const existing = await tx.get(`SELECT id FROM media WHERE stored_filename = ?`, storedFilename);
        if (existing) {
          mediaByFilename[filename] = { id: existing.id, url };
        } else {
          const info = await tx.run(
              `INSERT INTO media (original_filename, stored_filename, file_path, url, mime_type, file_size, alt_text, description, folder)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
            , 
              filename,
              storedFilename,
              `uploads/original/${filename}`,
              url,
              mime,
              stat.size,
              niceAltFromFilename(filename),
              'Authentic asset imported from climantra.com',
              classifyAssetFolder(filename)
            );
          mediaByFilename[filename] = { id: Number(info.lastInsertRowid), url };
        }
      }
    }

    const mId = (f) => mediaByFilename[f]?.id ?? null;
    const mUrl = (f) => mediaByFilename[f]?.url ?? `/uploads/original/${f}`;

    // 3. Global Site Settings (only seed if not already configured)
    const settingsSeed = [
      [
        'branding',
        'branding',
        {
          siteName: 'Climantra',
          tagline: 'Empowering Sustainable Development Through Knowledge, Innovation, and Action.',
          primaryLogoMediaId: mId('climantra-removebg-preview-150x150.png'),
          primaryLogoUrl: mUrl('climantra-removebg-preview-150x150.png'),
          altLogoMediaId: mId('climantra-removebg-preview.png'),
          altLogoUrl: mUrl('climantra-removebg-preview.png'),
          faviconMediaId: mId('cropped-climantra-removebg-preview.png'),
          faviconUrl: mUrl('cropped-climantra-removebg-preview.png'),
          primaryColor: '#6EA343',
          secondaryColor: '#294145',
          accentColor: '#6EA343',
          textColor: '#666666',
          headingFont: 'Oswald',
          bodyFont: 'Poppins',
          headingWeight: '600',
          bodyWeight: '400',
        },
      ],
      [
        'header',
        'header',
        {
          backgroundColor: '#FFFFFF',
          textColor: '#0E0E0E',
          activeColor: '#6EA343',
          sticky: true,
          showSocialIcons: true,
          showSearch: true,
          ctaLabel: 'Get Started',
          ctaUrl: '/contact',
          showCta: false,
          layout: 'standard',
        },
      ],
      [
        'footer',
        'footer',
        {
          logoMediaId: mId('climantra-removebg-preview.png'),
          logoUrl: mUrl('climantra-removebg-preview.png'),
          backgroundImageMediaId: mId('Group-5784@2x.png'),
          backgroundImageUrl: mUrl('Group-5784@2x.png'),
          backgroundColor: '#294145',
          textColor: '#FFFFFF',
          tagline: 'Empowering Sustainable Development Through Knowledge, Innovation, and Action.',
          description:
            'Climantra is a global environmental and sustainability consultancy and professional training organization dedicated to climate resilience, ESG excellence, and practical carbon management.',
          whyChooseTitle: 'Why Choose Climantra',
          whyChooseItems: [
            'Global Standards Expertise',
            'Practical Business Solutions',
            'Industry-Focused Approach',
            'Experienced Sustainability Professionals',
            'Customized Consultancy',
            'End-to-End Support',
          ],
          newsletterTitle: 'Get Interesting News',
          newsletterSubtitle: 'Subscribe to receive sustainability updates, upcoming trainings, and ESG insights.',
          copyrightText: '© 2024–2026 Climantra. All rights reserved.',
        },
      ],
      [
        'contact',
        'contact',
        {
          email: 'info@climantra.com',
          phone: '+92 306 8638133',
          secondaryPhone: '+92 3094790040',
          address: 'Lahore, Pakistan',
          googleMapsUrl: 'https://maps.google.com/maps?q=Lahore%20Pakistan&t=m&z=10&output=embed&iwloc=near',
          whatsappUrl: 'https://wa.me/message/IJZZAS4LSOLAL1',
          social: {
            facebook: 'https://www.facebook.com/profile.php?id=61590826270392',
            instagram: 'https://www.instagram.com/climan_tra',
            linkedin: 'https://www.linkedin.com/company/climanrta-private-limited',
            whatsapp: 'https://wa.me/message/IJZZAS4LSOLAL1',
            youtube: 'https://www.youtube.com/@Climantra',
          },
        },
      ],
      [
        'design',
        'design',
        {
          primaryColor: '#6EA343',
          secondaryColor: '#294145',
          accentColor: '#6EA343',
          darkSurface: '#101010',
          mintSurface: '#F4F9F0',
          iceSurface: '#EDF3F8',
          buttonRadius: '20px',
          containerWidth: '1140px',
          sectionPaddingY: '80px',
        },
      ],
    ];

    for (const [key, group, val] of settingsSeed) {
      await tx.run(
        `INSERT OR IGNORE INTO site_settings (setting_key, setting_group, value_json) VALUES (?, ?, ?)`
      , key, group, JSON.stringify(val));
    }

    // 4. Menus & Menu Items
    const menuDefs = [
      {
        name: 'Primary Header Navigation',
        slug: 'header-primary',
        location: 'header',
        description: 'Main top navigation bar links',
        items: [
          { label: 'Home', url: '/', order: 1 },
          { label: 'About', url: '/about', order: 2 },
          { label: 'Experts', url: '/experts', order: 3 },
          { label: 'Volunteers', url: '/volunteers', order: 4 },
          { label: 'Services', url: '/services', order: 5 },
          { label: 'Trainings', url: '/trainings', order: 6 },
          { label: 'Blog', url: '/blog', order: 7 },
          { label: 'Insights', url: '/insights', order: 8 },
          { label: 'Contact', url: '/contact', order: 9 },
        ],
      },
      {
        name: 'Footer Quick Links',
        slug: 'footer-quick-links',
        location: 'footer',
        description: 'Footer column 2 quick links',
        items: [
          { label: 'About Us', url: '/about', order: 1 },
          { label: 'Services', url: '/services', order: 2 },
          { label: 'Trainings & Events', url: '/trainings', order: 3 },
          { label: 'News & Articles', url: '/blog', order: 4 },
          { label: 'Expert Insights', url: '/insights', order: 5 },
          { label: 'Official Downloads', url: '/official-documents-downloads', order: 6 },
          { label: 'Contact Us', url: '/contact', order: 7 },
        ],
      },
    ];

    for (const m of menuDefs) {
      let existingMenu = await tx.get(`SELECT id FROM menus WHERE slug = ?`, m.slug);
      if (!existingMenu) {
        const info = await tx.run(`INSERT INTO menus (name, slug, location, description) VALUES (?, ?, ?, ?)`, m.name, m.slug, m.location, m.description);
        const menuId = Number(info.lastInsertRowid);
        for (const item of m.items) {
          await tx.run(
            `INSERT INTO menu_items (menu_id, label, url, target, is_external, is_visible, display_order)
             VALUES (?, ?, ?, '_self', 0, 1, ?)`
          , menuId, item.label, item.url, item.order);
        }
      }
    }

    // 5. Consultancy Services (All 6 Original Services)
    const servicesCount = (await tx.get(`SELECT COUNT(*) AS c FROM services`)).c;
    if (servicesCount === 0) {
      const servicesSeed = [
        {
          title: 'Climate Change & Carbon Management',
          slug: 'climate-change-carbon-management',
          short_description: 'Comprehensive GHG accounting, carbon footprint assessments, Net Zero strategies, and SBTi-aligned decarbonization roadmaps.',
          description:
            'We support organizations across sectors to measure, manage, and reduce their greenhouse gas emissions in alignment with ISO 14064-1, the GHG Protocol, and Science-Based Targets (SBTi).',
          features: [
            'GHG Inventory & Accounting (ISO 14064-1)',
            'Carbon Footprint Assessment',
            'Net Zero Strategy',
            'Science-Based Targets (SBTi)',
            'Decarbonization Roadmaps',
            'Climate Action Planning',
          ],
          img: 'a-dandelion-in-the-grass-is-illuminated-by-a-ray-o-2022-01-12-05-19-52-utc-1.jpg',
          icon: 'Globe',
          category: 'Carbon & Climate',
          external_url: 'https://planetflagship.com/climate-change-and-inequality/',
          order: 1,
        },
        {
          title: 'ESG & Sustainability Reporting',
          slug: 'esg-sustainability-reporting',
          short_description: 'End-to-end ESG strategy development, GRI Standards, IFRS S1 & S2 disclosures, and structured sustainability data management.',
          description:
            'Helping enterprises strengthen ESG governance and deliver investor-grade sustainability disclosures aligned with GRI Standards, IFRS S1 & S2, and international frameworks.',
          features: [
            'ESG Strategy Development',
            'ESG Reporting',
            'GRI Standards',
            'IFRS S1 & S2',
            'Sustainability Reports',
            'ESG Data Management',
          ],
          img: 'beautiful-green-algae-on-the-lake-in-summer-flyin-2022-04-05-07-26-18-utc-1.jpg',
          icon: 'FileSpreadsheet',
          category: 'ESG Advisory',
          external_url: '',
          order: 2,
        },
        {
          title: 'Climate Risk & Resilience',
          slug: 'climate-risk-resilience',
          short_description: 'Physical and transition climate risk assessments, scenario analysis, TCFD alignment, and organizational climate adaptation planning.',
          description:
            'Enabling forward-looking businesses to identify climate-related risks and opportunities, align with TCFD recommendations, and build operational climate resilience.',
          features: [
            'Climate Risk Assessment',
            'Climate Opportunity Assessment',
            'Climate Scenario Analysis',
            'TCFD Alignment',
            'Climate Adaptation Planning',
          ],
          img: 'construction-crew-installing-solar-panels-on-a-hou-2022-03-07-23-56-47-utc.jpg',
          icon: 'ShieldCheck',
          category: 'Climate Risk',
          external_url: '',
          order: 3,
        },
        {
          title: 'Sustainability Assessments & Ratings',
          slug: 'sustainability-assessments-ratings',
          short_description: 'CDP disclosure support, double materiality assessments, ESG maturity diagnostics, and supply chain benchmarking.',
          description:
            'Preparing organizations for high-scoring external disclosures and sustainability benchmarks through rigorous double materiality, supplier audits, and CDP readiness.',
          features: [
            'CDP Disclosure Support',
            'Double Materiality Assessment',
            'ESG Maturity Assessment',
            'Supplier Sustainability Assessment',
            'Sustainability Benchmarking',
          ],
          img: 'top-view-of-hands-holding-young-plant-2023-03-01-01-26-51-utc-1.jpg',
          icon: 'Award',
          category: 'Assessments & Ratings',
          external_url: '',
          order: 4,
        },
        {
          title: 'Circular Economy & Sustainability Strategy',
          slug: 'circular-economy-sustainability-strategy',
          short_description: 'Resource efficiency assessments, waste-to-value programs, sustainability roadmaps, governance, and measurable KPI design.',
          description:
            'Transforming linear resource flows into circular business models through waste audits, resource efficiency, governance frameworks, and actionable sustainability KPIs.',
          features: [
            'Circular Economy Strategy',
            'Resource Efficiency Assessment',
            'Waste Reduction Programs',
            'Sustainability Roadmaps',
            'Sustainability Governance',
            'KPI Development',
          ],
          img: 'teamwork-cleaning-and-recycling-with-black-woman-2023-02-15-00-38-12-utc.jpg',
          icon: 'Recycle',
          category: 'Circular Economy',
          external_url: '',
          order: 5,
        },
        {
          title: 'Environmental Compliance & Regulatory Advisory',
          slug: 'environmental-compliance-regulatory-advisory',
          short_description: 'Environmental compliance audits, EIA, IEE, environmental monitoring, and comprehensive Environmental Management Plans (EMP).',
          description:
            'Assisting industrial and infrastructure projects in maintaining full regulatory compliance through statutory environmental assessments, audits, monitoring, and EMP execution.',
          features: [
            'Environmental Compliance Audits',
            'Environmental Impact Assessment (EIA)',
            'Initial Environmental Examination (IEE)',
            'Environmental Monitoring',
            'Regulatory Compliance Support',
            'Environmental Management Plans (EMP)',
          ],
          img: 'young-woman-picking-up-plastic-at-rocky-beach-2022-12-16-09-53-34-utc-1.jpg',
          icon: 'Scale',
          category: 'Compliance & Regulatory',
          external_url: '',
          order: 6,
        },
      ];

      for (const s of servicesSeed) {
        await tx.run(
          `INSERT INTO services (title, slug, short_description, description, features_json, featured_media_id, icon, category, external_url, display_order, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
        , 
          s.title,
          s.slug,
          s.short_description,
          s.description,
          JSON.stringify(s.features),
          mId(s.img),
          s.icon,
          s.category,
          s.external_url,
          s.order
        );
      }
    }

    // 6. Experts (All 8 Original Climantra Experts)
    const expertsCount = (await tx.get(`SELECT COUNT(*) AS c FROM experts`)).c;
    if (expertsCount === 0) {
      const expertsSeed = [
        {
          full_name: 'Sadia Sarwar',
          designation: '(CEO) Environmentalist / Lead Auditor',
          location: 'Pakistan',
          biography:
            'CEO & Founder of Climantra. Environmentalist and certified Lead Auditor spearheading sustainability consulting, ESG integration, carbon accounting, and professional environmental training across Pakistan and internationally.',
          expertise: 'Environmental Management, ESG Strategy, ISO Lead Auditing, Climate Resilience',
          experience: 'Senior Leadership & Environmental Consultancy',
          img: 'webp.webp',
          social: { linkedin: 'https://www.linkedin.com/in/sadia-sarwar-environmentalist/' },
          featured: 1,
          order: 1,
        },
        {
          full_name: 'Dr. Rashid Rafique',
          designation: 'PMP Program Manager | Medical Device R&D & Product Development Leader',
          location: 'Fruit Heights, Utah, USA',
          biography:
            'Strategic Advisor and PMP-certified Program Manager bringing global leadership in R&D, evidence-based innovation, and cross-functional program delivery to Climantra initiatives.',
          expertise: 'Program Management (PMP), Strategic Advisory, R&D Leadership',
          experience: 'International R&D & Strategic Program Leadership',
          img: 'rashid-rafique.webp',
          social: {},
          featured: 0,
          order: 2,
        },
        {
          full_name: 'UMER SIDDIQUE',
          designation: 'HSE Manager / Advisor',
          location: 'Riyadh, KSA',
          biography:
            'Health, Safety, and Environment Manager and Advisor based in Riyadh, KSA, advising industrial enterprises on workplace safety systems, ISO HSE standards, and operational risk management.',
          expertise: 'HSE Management Systems, Risk Management, Occupational Safety',
          experience: 'Regional HSE Advisory (KSA & Middle East)',
          img: 'umer-sidique.webp',
          social: {},
          featured: 1,
          order: 3,
        },
        {
          full_name: 'SADAF SARWAR',
          designation: 'Business Development Manager',
          location: 'Pakistan',
          biography:
            'Leads strategic partnerships, corporate training outreach, and client engagement at Climantra, connecting organizations with tailored sustainability and environmental solutions.',
          expertise: 'Business Development, Client Partnerships, Sustainability Outreach',
          experience: 'Corporate Engagement & Strategic Growth',
          img: 'sadaf-sarwar.webp',
          social: {},
          featured: 0,
          order: 4,
        },
        {
          full_name: 'SADIA ARSHAD',
          designation: 'Legal & Policy Expert',
          location: 'Pakistan',
          biography:
            'Environmental law and policy specialist guiding clients on statutory compliance, environmental governance, regulatory alignment, and sustainable policy frameworks.',
          expertise: 'Environmental Law, Regulatory Compliance, Sustainability Policy',
          experience: 'Legal & Environmental Policy Advisory',
          img: 'sadaf-arshad.webp',
          social: { linkedin: 'https://www.linkedin.com/in/sadiaarshad/' },
          featured: 1,
          order: 5,
        },
        {
          full_name: 'Chauhdry Saif Farooqi',
          designation: 'HSEQ Expert',
          location: 'Australia',
          biography:
            'International Health, Safety, Environment, and Quality (HSEQ) specialist based in Australia supporting best-practice quality and environmental management systems.',
          expertise: 'HSEQ Systems, International Standards, Compliance Audits',
          experience: 'International HSEQ Specialist (Australia)',
          img: 'saif-farooqi.webp',
          social: {},
          featured: 0,
          order: 6,
        },
        {
          full_name: 'ABDUL REHMAN',
          designation: 'Senior Environmental Consultant | ESIA Specialist | Sustainability & GHG Expert',
          location: 'Kingdom of Bahrain',
          biography:
            'Senior Environmental Consultant specializing in Environmental & Social Impact Assessments (ESIA), greenhouse gas accounting, sustainability frameworks, and climate resilience across the GCC.',
          expertise: 'ESIA, GHG Accounting, Sustainability Advisory, Environmental Impact',
          experience: 'Senior Environmental & GHG Consultancy (Bahrain / GCC)',
          img: 'adul-rehman.webp',
          social: {},
          featured: 1,
          order: 7,
        },
        {
          full_name: 'Dr. Muhammad Farooq',
          designation: 'Ex-Director PNAC',
          location: 'Islamabad, Pakistan',
          biography:
            'Former Director at the Pakistan National Accreditation Council (PNAC), contributing deep institutional expertise in accreditation, conformity assessment, and international ISO standards.',
          expertise: 'Accreditation, ISO Standards, Quality Infrastructure, Conformity Assessment',
          experience: 'National Standards & Accreditation Leadership',
          img: 'dr-farooq.webp',
          social: {},
          featured: 0,
          order: 8,
        },
      ];

      for (const ex of expertsSeed) {
        await tx.run(
          `INSERT INTO experts (full_name, designation, location, biography, profile_media_id, expertise, experience, social_links_json, is_featured, display_order, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
        , 
          ex.full_name,
          ex.designation,
          ex.location,
          ex.biography,
          mId(ex.img),
          ex.expertise,
          ex.experience,
          JSON.stringify(ex.social),
          ex.featured,
          ex.order
        );
      }
    }

    // 7. Volunteers (All 7 Original Climantra Volunteers)
    const volCount = (await tx.get(`SELECT COUNT(*) AS c FROM volunteers`)).c;
    if (volCount === 0) {
      const volunteersSeed = [
        { name: 'Aima Asim Khan', position: 'Volunteer', img: 'aima-asim.webp', featured: 0, order: 1, desc: 'Contributing to Climantra environmental awareness campaigns and youth climate advocacy.' },
        { name: 'Saba Sarwar', position: 'Volunteer', img: 'saba-sarwar.webp', featured: 0, order: 2, desc: 'Supporting sustainability outreach, community education, and green initiatives.' },
        { name: 'MUHAMMAD JUNAID', position: 'Volunteer', img: 'junaid.webp', featured: 1, order: 3, desc: 'Active Climantra volunteer driving tree plantation drives and local sustainability programs.' },
        { name: 'SOHAIL AHMAD', position: 'Volunteer', img: 'sohail-ahmad.webp', featured: 0, order: 4, desc: 'Dedicated to community clean-up drives and grassroots climate resilience actions.' },
        { name: 'MUHAMMAD ASIF', position: 'Volunteer', img: 'asif.webp', featured: 1, order: 5, desc: 'Participating in Climantra fieldwork, environmental awareness, and sustainability workshops.' },
        { name: 'ASIM JAVEED', position: 'Volunteer', img: 'asim-javed.webp', featured: 1, order: 6, desc: 'Advocating responsible waste reduction and community environmental stewardship.' },
        { name: 'SANA ULLAH FAROOQI', position: 'Volunteer', img: 'sanaullah.webp', featured: 1, order: 7, desc: 'Supporting Climantra climate action events, workshops, and community green campaigns.' },
      ];
      for (const v of volunteersSeed) {
        await tx.run(
          `INSERT INTO volunteers (name, position, description, profile_media_id, social_links_json, is_featured, display_order, status)
           VALUES (?, ?, ?, ?, '{}', ?, ?, 'published')`
        , v.name, v.position, v.desc, mId(v.img), v.featured, v.order);
      }
    }

    // 8. Trainings (All 3 Genuine Climantra Trainings)
    const trainCount = (await tx.get(`SELECT COUNT(*) AS c FROM trainings`)).c;
    if (trainCount === 0) {
      const brochureId = mId('Climantra-Professional-Training-Programe_compressed.pdf');
      const trainingsSeed = [
        {
          title: 'Mastering HSE Management Systems — Accelerating Careers in Health, Safety & Environment',
          slug: 'mastering-hse-management-systems',
          description:
            "Ready to Accelerate Your Career in Health, Safety & Environment? Success in today's industries isn't just about technical knowledge—it's about understanding how to create safer workplaces, manage risks effectively, and implement internationally recognized HSE Management Systems.",
          img: 'an-adult-man-helps-children-to-plant-a-tree-at-an-2022-11-07-09-46-06-utc-1.jpg',
          brochure: brochureId,
          event_date: '2026-07-25',
          schedule_text: '25 July 2026 • 11:00 AM – 1:00 PM (PKT)',
          location: 'Lahore (Online/Onsite)',
          registration_url: 'https://lnkd.in/dXvTPHUD',
          category: 'HSE Management',
          order: 1,
        },
        {
          title: 'IFRS S1 & IFRS S2 Sustainability Disclosure Standards',
          slug: 'ifrs-s1-ifrs-s2-sustainability-disclosure-standards',
          description:
            'Understand sustainability-related financial disclosures and climate-related reporting requirements aligned with ISSB IFRS S1 and IFRS S2 standards.',
          img: 'mom-and-son-planting-plant-together-in-garden-2022-09-27-00-42-28-utc-1.jpg',
          brochure: brochureId,
          event_date: '2026-08-15',
          schedule_text: 'August 2026 • 2-Day Training • 10:00 AM – 5:00 PM',
          location: 'Lahore (Online/Onsite)',
          registration_url: 'https://forms.gle/wz2mZahTQ3V7rYNdA',
          category: 'ESG & Reporting',
          order: 2,
        },
        {
          title: 'CDP Reporting & Disclosure',
          slug: 'cdp-reporting-and-disclosure',
          description:
            'Learn the CDP questionnaire, scoring methodology, governance expectations, and practical disclosure requirements for organizations.',
          img: 'cheerful-family-planting-tree-together-in-their-ba-2022-09-27-00-43-42-utc-1.jpg',
          brochure: brochureId,
          event_date: '2026-08-29',
          schedule_text: 'August 2026 • 2-Day Training • 10:00 AM – 5:00 PM',
          location: 'Lahore (Online/Onsite)',
          registration_url: 'https://forms.gle/ipqNoDwkiuYQBysq9',
          category: 'Carbon & Disclosure',
          order: 3,
        },
      ];
      for (const t of trainingsSeed) {
        await tx.run(
          `INSERT INTO trainings (title, slug, description, featured_media_id, brochure_media_id, event_date, schedule_text, location, registration_url, category, display_order, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
        , 
          t.title,
          t.slug,
          t.description,
          mId(t.img),
          t.brochure,
          t.event_date,
          t.schedule_text,
          t.location,
          t.registration_url,
          t.category,
          t.order
        );
      }
    }

    // 9. Testimonials / Expert Insights (4 Original Entries)
    const testCount = (await tx.get(`SELECT COUNT(*) AS c FROM testimonials`)).c;
    if (testCount === 0) {
      const testSeed = [
        {
          client_name: 'Sadia Sarwar',
          designation: 'CEO & Founder — Climantra',
          img: 'sadia-ceo.webp',
          content:
            "Climantra's commitment to sustainability, environmental stewardship, and climate action reflects the urgent need for responsible leadership in today's world. Through technical expertise and innovative solutions, the organization is creating measurable environmental impact while helping businesses align with global sustainability goals.",
          rating: 5,
          order: 1,
        },
        {
          client_name: 'Abdul Rehman',
          designation: 'Senior Environmental & Sustainability Expert',
          img: 'adul-rehman.webp',
          content:
            "Climantra demonstrates a practical and results-oriented approach to environmental management. The team's dedication to sustainability, climate resilience, and greenhouse gas management positions the organization as a trusted partner for businesses seeking long-term environmental and social value.",
          rating: 5,
          order: 2,
        },
        {
          client_name: 'Dr. Rashid Rafique',
          designation: 'PMP – Strategic Advisor',
          img: 'rashid-rafique.webp',
          content:
            "Climantra is building a platform where innovation, sustainability, and professional excellence converge. The organization's focus on capacity building, strategic thinking, and evidence-based solutions will contribute significantly to addressing environmental and climate-related challenges.",
          rating: 5,
          order: 3,
        },
        {
          client_name: 'Umer Siddique',
          designation: 'HSE Manager / Advisor — Riyadh, KSA',
          img: 'umer-sidique.webp',
          content:
            'Through internationally aligned HSE training and practical sustainability advisory, Climantra empowers professionals and organizations to turn environmental compliance into operational excellence.',
          rating: 5,
          order: 4,
        },
      ];
      for (const ts of testSeed) {
        await tx.run(
          `INSERT INTO testimonials (client_name, designation, profile_media_id, content, rating, display_order, status)
           VALUES (?, ?, ?, ?, ?, ?, 'published')`
        , ts.client_name, ts.designation, mId(ts.img), ts.content, ts.rating, ts.order);
      }
    }

    // 10. Blog Categories, Tags & Original Published Blog Post
    const catDefs = [
      ['Environmental Education', 'environmental-education', 'Research and guides on environmental education and sustainable behavior'],
      ['Climate Action & Carbon', 'climate-action-carbon', 'GHG accounting, Net Zero roadmaps, and climate resilience'],
      ['ESG & Sustainability', 'esg-sustainability', 'IFRS S1/S2, GRI reporting, and corporate ESG leadership'],
    ];
    for (const [name, slug, desc] of catDefs) {
      await tx.run(`INSERT OR IGNORE INTO blog_categories (name, slug, description) VALUES (?, ?, ?)`, name, slug, desc);
    }
    const eduCat = await tx.get(`SELECT id FROM blog_categories WHERE slug = 'environmental-education'`);

    const tagNames = [
      ['Environmental Education', 'environmental-education'],
      ['Sustainable Development', 'sustainable-development'],
      ['Conservation', 'conservation'],
      ['Waste Management', 'waste-management'],
      ['Climate Action', 'climate-action'],
      ['UNESCO ESD', 'unesco-esd'],
    ];
    for (const [name, slug] of tagNames) {
      await tx.run(`INSERT OR IGNORE INTO blog_tags (name, slug) VALUES (?, ?)`, name, slug);
    }

    const blogCount = (await tx.get(`SELECT COUNT(*) AS c FROM blogs`)).c;
    if (blogCount === 0) {
      const blogInfo = await tx.run(
          `INSERT INTO blogs (
            title, slug, legacy_slug, excerpt, content_html, featured_media_id, author_name, category_id,
            meta_title, meta_description, meta_keywords, canonical_url, og_title, og_description, og_image_media_id,
            robots, publish_date, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'index, follow', ?, 'published')`
        , 
          'Environmental Education: From Knowledge to Responsible Action',
          'environmental-education-from-knowledge-to-responsible-action',
          'hello-world',
          'Environmental problems such as pollution, climate change, water scarcity, deforestation, and biodiversity loss affect communities worldwide. This article examines how environmental education builds responsible behavior, civic participation, conservation, and sustainable lifestyles.',
          ORIGINAL_BLOG_HTML,
          mId('teamwork-cleaning-and-recycling-with-black-woman-2023-02-15-00-38-12-utc.jpg'),
          'Climantra Editorial Team',
          eduCat?.id || null,
          'Environmental Education: From Knowledge to Responsible Action | Climantra',
          'Examining the role of environmental education in promoting responsible behavior, waste reduction, civic responsibility, conservation, and sustainable lifestyles.',
          'environmental education, sustainable development, environmental awareness, conservation, waste management, sustainable lifestyles',
          '/blog/environmental-education-from-knowledge-to-responsible-action',
          'Environmental Education: From Knowledge to Responsible Action',
          'How environmental education connects knowledge with responsible everyday action, waste reduction, and sustainable communities.',
          mId('teamwork-cleaning-and-recycling-with-black-woman-2023-02-15-00-38-12-utc.jpg'),
          '2026-06-17T19:52:54Z'
        );
      const blogId = Number(blogInfo.lastInsertRowid);
      const allTags = await tx.all(`SELECT id FROM blog_tags`);
      for (const tg of allTags) {
        await tx.run(`INSERT OR IGNORE INTO blog_tag_relations (blog_id, tag_id) VALUES (?, ?)`, blogId, tg.id);
      }
    }

    // 11. Pages & Visual Page Builder Sections (All 10 Core Public Pages)
    const pagesCount = (await tx.get(`SELECT COUNT(*) AS c FROM pages`)).c;
    if (pagesCount === 0) {
      const createPageWithSections = async (pageData, sections) => {
        const info = await tx.run(
            `INSERT INTO pages (
              title, slug, template, status, is_homepage, is_system, excerpt,
              seo_title, seo_description, seo_keywords, canonical_url,
              og_title, og_description, og_image_media_id, robots, published_at
            ) VALUES (?, ?, ?, 'published', ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, 'index, follow', datetime('now'))`
          , 
            pageData.title,
            pageData.slug,
            pageData.template || 'default',
            pageData.is_homepage ? 1 : 0,
            pageData.excerpt || '',
            pageData.seo_title || `${pageData.title} – Climantra`,
            pageData.seo_description || '',
            pageData.seo_keywords || '',
            pageData.canonical_url || (pageData.is_homepage ? '/' : `/${pageData.slug}`),
            pageData.og_title || `${pageData.title} – Climantra`,
            pageData.og_description || pageData.seo_description || '',
            mId(pageData.og_image || 'a-dandelion-in-the-grass-is-illuminated-by-a-ray-o-2022-01-12-05-19-52-utc-1.jpg')
          );
        const pageId = Number(info.lastInsertRowid);
        for (let idx = 0; idx < sections.length; idx++) { const sec = sections[idx];
          await tx.run(
            `INSERT INTO page_sections (page_id, section_type, section_key, title, subtitle, description, config_json, is_visible, display_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
          , 
            pageId,
            sec.section_type,
            sec.section_key || `sec_${idx + 1}`,
            sec.title || '',
            sec.subtitle || '',
            sec.description || '',
            JSON.stringify(sec.config || {}),
            idx + 1);
        }
      };

      // --- PAGE 1: HOME ---
      await createPageWithSections(
        {
          title: 'Home',
          slug: 'home',
          is_homepage: true,
          excerpt: 'Expert Consultancy and Professional Training in Climate Change, ESG, Carbon Management, and Sustainability.',
          seo_title: 'Home – Climantra | Sustainability Consultancy & Professional Training',
          seo_description:
            'Climantra empowers sustainable growth through expert consultancy and professional training in Climate Change, ESG, Carbon Management, GHG Accounting, and Net Zero strategies.',
          seo_keywords: 'Climantra, sustainability consultancy, ESG reporting, carbon management, GHG accounting, climate change training, Lahore Pakistan',
        },
        [
          {
            section_type: 'hero_banner',
            section_key: 'home_hero',
            title: 'Empowering Sustainable Growth',
            subtitle: 'Sustainability. Innovation. Impact',
            description: 'Expert Consultancy and Professional training in Climate Change, ESG, Carbon management, and sustainability.',
            config: {
              variant: 'carousel',
              height: '760px',
              overlayColor: 'rgba(16, 16, 16, 0.67)',
              slides: [
                {
                  eyebrow: 'Sustainability. Innovation. Impact',
                  heading: 'Empowering Sustainable Growth',
                  description: 'Expert Consultancy and Professional training in Climate Change, ESG, Carbon management, and sustainability.',
                  buttonLabel: 'Get Started',
                  buttonUrl: '/services',
                  backgroundImage: mUrl('a-dandelion-in-the-grass-is-illuminated-by-a-ray-o-2022-01-12-05-19-52-utc-1.jpg'),
                  backgroundMediaId: mId('a-dandelion-in-the-grass-is-illuminated-by-a-ray-o-2022-01-12-05-19-52-utc-1.jpg'),
                },
                {
                  eyebrow: 'Climate Solutions for Tomorrow',
                  heading: 'Building Low-Carbon Businesses For a Sustainable Future',
                  description:
                    'Supporting Organizations with GHG accounting, carbon footprint assessments, Net Zero strategies, decarbonization roadmaps, and climate action planning.',
                  buttonLabel: 'Get Started',
                  buttonUrl: '/contact',
                  backgroundImage: mUrl('an-adult-man-helps-children-to-plant-a-tree-at-an-2022-11-07-09-46-06-utc-1.jpg'),
                  backgroundMediaId: mId('an-adult-man-helps-children-to-plant-a-tree-at-an-2022-11-07-09-46-06-utc-1.jpg'),
                },
                {
                  eyebrow: 'ESG & Sustainability Advisory',
                  heading: 'Turning Sustainability Commitments into Measurable Results',
                  description:
                    'Helping organizations strengthen ESG performance through strategy development, sustainability reporting, climate risk assessments, and international best practices.',
                  buttonLabel: 'Explore ESG Services',
                  buttonUrl: '/services',
                  backgroundImage: mUrl('beautiful-green-algae-on-the-lake-in-summer-flyin-2022-04-05-07-26-18-utc-1.jpg'),
                  backgroundMediaId: mId('beautiful-green-algae-on-the-lake-in-summer-flyin-2022-04-05-07-26-18-utc-1.jpg'),
                },
              ],
            },
          },
          {
            section_type: 'services_grid',
            section_key: 'home_pillars',
            title: 'Core Pillars',
            subtitle: '',
            description: '',
            config: {
              variant: 'pillars_overlap',
              backgroundColor: '#FFFFFF',
              columns: 3,
              pillars: [
                {
                  title: 'Consultancy Services',
                  icon: 'Briefcase',
                  url: '/services',
                  buttonLabel: 'Explore Consultancy',
                  items: [
                    'Climate Change & Carbon Management',
                    'ESG & Sustainability Reporting',
                    'Climate Risk & Resilience',
                    'Sustainability Strategy & Roadmaps',
                    'Circular Economy Solutions',
                  ],
                },
                {
                  title: 'Professional Training',
                  icon: 'GraduationCap',
                  url: mUrl('Climantra-Professional-Training-Programe_compressed.pdf'),
                  isExternal: true,
                  buttonLabel: 'Download Training Brochure',
                  items: [
                    'Industry-Focused Training Programs',
                    'ESG & Sustainability Reporting',
                    'Carbon Management & GHG Accounting',
                    'Climate Risk & Net Zero',
                    'International Standards & Best Practices',
                  ],
                },
                {
                  title: 'Capacity Building & Career Development',
                  icon: 'Users',
                  url: '/experts',
                  buttonLabel: 'Meet Our Experts',
                  items: [
                    'Professional Internships',
                    'Volunteer Programs',
                    'Real-World Projects',
                    'Professional Networking',
                    'Hands-on Sustainability Experience',
                  ],
                },
              ],
            },
          },
          {
            section_type: 'about_section',
            section_key: 'home_vision',
            title: 'Empowering Sustainability. Driving Impact.',
            subtitle: 'Our Vision',
            description:
              'Climantra is a global environmental and sustainability company dedicated to advancing climate resilience, environmental stewardship, circular economy solutions, and sustainable development. We provide scientific, technical, and strategic services in environmental management, climate change mitigation and adaptation, sustainability assessment, waste-to-value innovation, resource efficiency, environmental research, and capacity building. Our mission is to transform environmental challenges into sustainable opportunities that create lasting value for society, businesses, and future generations.',
            config: {
              backgroundColor: '#FFFFFF',
              highlightWords: ['Sustainability', 'Impact'],
              primaryImage: mUrl('sadia-1.webp'),
              primaryMediaId: mId('sadia-1.webp'),
              secondaryImage: mUrl('climantra-tree-1.webp'),
              secondaryMediaId: mId('climantra-tree-1.webp'),
              ceoImage: mUrl('sadia-ceo.webp'),
              ceoMediaId: mId('sadia-ceo.webp'),
              ceoName: 'Sadia Sarwar - CEO',
              hotlineLabel: 'For any inquiries call the hotline:',
              hotlinePhone: '+92 306 8638133',
              hotlineUrl: 'https://wa.me/message/IJZZAS4LSOLAL1',
            },
          },
          {
            section_type: 'cta',
            section_key: 'home_planetflagship',
            title: 'Our Latest Blogs',
            subtitle: 'Knowledge Collaboration',
            description:
              'We proudly collaborate with our sister platform Planetflagship.com, sharing our commitment to sustainability, climate action, and responsible development.',
            config: {
              variant: 'collaboration_strip',
              backgroundColor: '#F4F9F0',
              textColor: '#294145',
              buttonLabel: 'Visit Planetflagship.com',
              buttonUrl: 'https://planetflagship.com/',
              isExternal: true,
              secondaryButtonLabel: 'Read Climantra Blog',
              secondaryButtonUrl: '/blog',
            },
          },
          {
            section_type: 'statistics',
            section_key: 'home_time_to_change',
            title: 'Empowering Organizations For a Sustainable Future',
            subtitle: 'Time To Change',
            description:
              'Helping organizations integrate sustainability into strategy, operations, and decision-making through expert consultancy, professional training, and practical climate solutions.',
            config: {
              backgroundColor: '#101010',
              textColor: '#FFFFFF',
              headingColor: '#FFFFFF',
              highlightWord: 'Sustainable Future',
              primaryImage: mUrl('sadia-1.webp'),
              primaryMediaId: mId('sadia-1.webp'),
              secondaryImage: mUrl('climantra-tree-1.webp'),
              secondaryMediaId: mId('climantra-tree-1.webp'),
              stats: [
                { value: 'ISO 14064', label: 'GHG Accounting, Carbon Footprint, Net Zero Strategy' },
                { value: 'TCFD', label: 'Sustainability Roadmaps, Resource Efficiency, Climate Risk' },
                { value: 'GRI / IFRS', label: 'ESG Strategy, GRI, IFRS S1 & S2, Sustainability Reports' },
                { value: '100%', label: 'ESG, Carbon Management, Corporate & Professional Training' },
              ],
            },
          },
          {
            section_type: 'image_gallery',
            section_key: 'home_community_gallery',
            title: 'Together For a More Sustainable Future',
            subtitle: 'Community Engagement',
            description:
              'At Climantra, our commitment extends beyond consultancy and training through environmental awareness campaigns, tree plantation drives, and community climate action.',
            config: {
              backgroundColor: '#FFFFFF',
              highlightWord: 'Sustainable Future',
              columns: 3,
              images: [
                { url: mUrl('sadia-mission.webp'), mediaId: mId('sadia-mission.webp'), caption: 'Climantra Leadership & Community Outreach' },
                { url: mUrl('climantra-tree-1.webp'), mediaId: mId('climantra-tree-1.webp'), caption: 'Tree Plantation Drive' },
                { url: mUrl('sadaf-plantation.webp'), mediaId: mId('sadaf-plantation.webp'), caption: 'Green Plantation Campaign' },
                { url: mUrl('sadia-1.webp'), mediaId: mId('sadia-1.webp'), caption: 'Community Sustainability Session' },
                { url: mUrl('awareness.webp'), mediaId: mId('awareness.webp'), caption: 'Environmental Awareness Workshop' },
                { url: mUrl('climantra-plant.webp'), mediaId: mId('climantra-plant.webp'), caption: 'Growing a Greener Tomorrow' },
              ],
            },
          },
          {
            section_type: 'services_grid',
            section_key: 'home_consultancy_services',
            title: 'Our Consultancy Services',
            subtitle: 'Our Campaign',
            description:
              'Helping organizations achieve sustainable growth through expert sustainability, climate, and ESG solutions tailored to their business needs.',
            config: {
              variant: 'cards',
              backgroundColor: '#F9F9F9',
              columns: 3,
              limit: 3,
              buttonLabel: 'View All Services',
              buttonUrl: '/services',
            },
          },
          {
            section_type: 'cta',
            section_key: 'home_programs_split',
            title: 'Get Involved With Climantra Programs',
            subtitle: 'Community & Careers',
            description: '',
            config: {
              variant: 'dual_cards',
              cards: [
                {
                  title: 'Join Our Volunteer Program',
                  backgroundImage: mUrl('group-of-volunteer-planting-2021-08-28-17-20-48-utc-1.jpg'),
                  backgroundMediaId: mId('group-of-volunteer-planting-2021-08-28-17-20-48-utc-1.jpg'),
                  items: [
                    'Environmental Awareness Campaigns',
                    'Tree Plantation Drives',
                    'Community Clean-up Activities',
                    'Sustainability Events',
                    'Climate Action Initiatives',
                  ],
                  buttonLabel: 'Apply as Volunteer',
                  buttonUrl: 'https://forms.gle/8vd13uf4keFwrEm29',
                  isExternal: true,
                },
                {
                  title: 'Join Our Internship Program',
                  backgroundImage: mUrl('top-view-of-hands-holding-young-plant-2023-03-01-01-26-51-utc-1.jpg'),
                  backgroundMediaId: mId('top-view-of-hands-holding-young-plant-2023-03-01-01-26-51-utc-1.jpg'),
                  items: [
                    'Practical Project Experience',
                    'ESG & Sustainability Exposure',
                    'Climate & Carbon Management',
                    'Professional Mentorship',
                    'Skill Development & Networking',
                  ],
                  buttonLabel: 'Apply for Internship',
                  buttonUrl: 'https://forms.gle/rdWxFq2y8JE4UvCA9',
                  isExternal: true,
                },
              ],
            },
          },
          {
            section_type: 'vision_mission',
            section_key: 'home_vision_mission',
            title: 'Love Nature, Save Nature, And Stay Close To Nature',
            subtitle: 'Vision & Mission',
            description:
              'At Climantra, we believe that sustainability is the foundation of a resilient and prosperous future. Through innovation, expertise, and strategic guidance, we help organizations address environmental challenges and transform them into opportunities for long-term growth.',
            config: {
              backgroundColor: '#294145',
              textColor: '#FFFFFF',
              headingColor: '#FFFFFF',
              secondParagraph:
                'Our commitment is to empower businesses and communities with practical solutions that promote climate resilience, resource efficiency, and responsible development, creating lasting value for present and future generations.',
              image: mUrl('sadia-mission.webp'),
              mediaId: mId('sadia-mission.webp'),
              buttonLabel: 'Learn More About Us',
              buttonUrl: '/about',
            },
          },
          {
            section_type: 'experts_grid',
            section_key: 'home_experts',
            title: 'Meet Our Experts',
            subtitle: 'Our Team',
            description:
              'Our team of dedicated professionals combines expertise, innovation, and passion to deliver impactful environmental solutions and lasting value.',
            config: {
              backgroundColor: '#FFFFFF',
              columns: 4,
              featuredOnly: true,
              limit: 4,
              buttonLabel: 'View All Experts',
              buttonUrl: '/experts',
            },
          },
          {
            section_type: 'text_image',
            section_key: 'home_become_volunteer',
            title: 'Become a Volunteer',
            subtitle: 'How We Help',
            description:
              'Join Climantra and become part of a mission-driven community dedicated to protecting the environment. Contribute your skills, time, and passion toward real sustainability and climate action projects. Together, we can create meaningful impact and build a cleaner, greener future for all.',
            config: {
              variant: 'volunteer_green_card',
              backgroundColor: '#6EA343',
              textColor: '#FFFFFF',
              buttonLabel: 'Join Us Now',
              buttonUrl: 'https://forms.gle/8vd13uf4keFwrEm29',
              isExternal: true,
              images: [
                { url: mUrl('asian-little-girl-is-planting-plants-in-the-house-2022-09-09-02-33-38-utc-1.jpg'), mediaId: mId('asian-little-girl-is-planting-plants-in-the-house-2022-09-09-02-33-38-utc-1.jpg') },
                { url: mUrl('climantra-tree-1.webp'), mediaId: mId('climantra-tree-1.webp') },
                { url: mUrl('awareness.webp'), mediaId: mId('awareness.webp') },
              ],
            },
          },
          {
            section_type: 'training_grid',
            section_key: 'home_trainings',
            title: "We're On a Mission To Protect Our Beloved Environment!",
            subtitle: 'Helping Hands',
            description:
              'Climantra is dedicated to delivering innovative environmental solutions, empowering sustainable development, and driving meaningful climate action for a greener and more resilient future.',
            config: {
              backgroundColor: '#F9F9F9',
              columns: 3,
              limit: 3,
              buttonLabel: 'View All Events',
              buttonUrl: '/trainings',
            },
          },
          {
            section_type: 'testimonials',
            section_key: 'home_insights',
            title: 'Driven by Expertise. Committed to Sustainability.',
            subtitle: 'Experts Insights',
            description:
              "Our team brings together expertise in sustainability, climate change, ESG, and environmental management to help organizations navigate today's environmental challenges.",
            config: {
              backgroundColor: '#FFFFFF',
              columns: 3,
              limit: 3,
              buttonLabel: 'View More',
              buttonUrl: '/insights',
            },
          },
          {
            section_type: 'contact_form',
            section_key: 'home_contact_cta',
            title: 'Do You Have Any Questions?',
            subtitle: 'Help Us Now',
            description: 'Heaven Is Right Here Hence Let Us Save It Today. Reach out to our consultancy and training team.',
            config: {
              variant: 'split_dark_cta',
              ctaHeading: 'Heaven Is Right Here Hence Let Us Save It Today',
              ctaButtonLabel: 'Contact Now on WhatsApp',
              ctaButtonUrl: 'https://wa.me/message/IJZZAS4LSOLAL1',
              ctaBackgroundImage: mUrl('group-of-volunteer-planting-2021-08-28-17-20-48-utc-1.jpg'),
              ctaBackgroundMediaId: mId('group-of-volunteer-planting-2021-08-28-17-20-48-utc-1.jpg'),
              sourcePage: 'home',
            },
          },
          {
            section_type: 'video_section',
            section_key: 'home_videos',
            title: 'Get Involved Today',
            subtitle: 'Climantra Media & Training Highlights',
            description: 'Watch highlights from our Climantra Internship Program and ISO 14064 GHG Fundamentals sessions.',
            config: {
              backgroundColor: '#F4F9F0',
              videos: [
                { title: 'Climantra Internship Program', embedUrl: 'https://www.youtube.com/embed/50s-aFTrpIU' },
                { title: 'ISO 14064 Fundamentals', embedUrl: 'https://www.youtube.com/embed/1t0v1nSrM34' },
              ],
            },
          },
          {
            section_type: 'blog_grid',
            section_key: 'home_blogs',
            title: 'Recent Posts and Updates',
            subtitle: 'Our Blogs Offers',
            description: 'Research articles, sustainability insights, and environmental education perspectives from Climantra.',
            config: {
              backgroundColor: '#FFFFFF',
              columns: 2,
              limit: 3,
              buttonLabel: 'Explore All Articles',
              buttonUrl: '/blog',
            },
          },
        ]
      );

      // --- PAGE 2: ABOUT ---
      await createPageWithSections(
        {
          title: 'About',
          slug: 'about',
          seo_title: 'About Us – Climantra',
          seo_description:
            "Climantra is a leading sustainability training and environmental consultancy organization supporting Pakistan's transition toward a greener, more resilient economy.",
        },
        [
          {
            section_type: 'hero_banner',
            section_key: 'about_banner',
            title: 'About Us',
            subtitle: 'Home > About Us',
            description: '',
            config: {
              variant: 'page_banner',
              backgroundImage: mUrl('a-dandelion-in-the-grass-is-illuminated-by-a-ray-o-2022-01-12-05-19-52-utc-1.jpg'),
              backgroundMediaId: mId('a-dandelion-in-the-grass-is-illuminated-by-a-ray-o-2022-01-12-05-19-52-utc-1.jpg'),
            },
          },
          {
            section_type: 'text_section',
            section_key: 'about_intro',
            title: 'Who We Are',
            subtitle: 'Training-First Sustainability Leadership',
            description:
              "Climantra is a leading sustainability training and environmental consultancy organization established to support Pakistan's transition toward a greener, more resilient, and resource-efficient economy. Our work focuses on sustainable development, environmental management, climate action, ESG integration, renewable energy, circular economy, environmental compliance, and green infrastructure. Through a unique training-first philosophy, we help organizations build internal capacity while providing consultancy support that transforms knowledge into action.",
            config: { backgroundColor: '#FFFFFF', alignment: 'center' },
          },
          {
            section_type: 'about_section',
            section_key: 'about_vision',
            title: 'Empowering Sustainability. Driving Impact.',
            subtitle: 'Our Vision',
            description:
              'Climantra is a global environmental and sustainability company dedicated to advancing climate resilience, environmental stewardship, circular economy solutions, and sustainable development. We provide scientific, technical, and strategic services in environmental management, climate change mitigation and adaptation, sustainability assessment, waste-to-value innovation, resource efficiency, environmental research, and capacity building. Our mission is to transform environmental challenges into sustainable opportunities that create lasting value for society, businesses, and future generations.',
            config: {
              backgroundColor: '#F9F9F9',
              highlightWords: ['Sustainability', 'Impact'],
              primaryImage: mUrl('sadia.webp'),
              primaryMediaId: mId('sadia.webp'),
              secondaryImage: mUrl('climantra-tree-1.webp'),
              secondaryMediaId: mId('climantra-tree-1.webp'),
              ceoImage: mUrl('sadia-ceo.webp'),
              ceoMediaId: mId('sadia-ceo.webp'),
              ceoName: 'Sadia Sarwar – CEO & Founder',
              hotlineLabel: 'For any inquiries call the hotline:',
              hotlinePhone: '+92 306 8638133',
              hotlineUrl: 'https://wa.me/message/IJZZAS4LSOLAL1',
            },
          },
          {
            section_type: 'cta',
            section_key: 'about_planetflagship',
            title: 'Our Latest Blogs',
            subtitle: 'Knowledge Collaboration',
            description:
              'We proudly collaborate with our other website Planetflagship.com who share our commitment to sustainability, climate action, and responsible development.',
            config: {
              variant: 'collaboration_strip',
              backgroundColor: '#F4F9F0',
              buttonLabel: 'Visit Planetflagship.com',
              buttonUrl: 'https://planetflagship.com/',
              isExternal: true,
            },
          },
          {
            section_type: 'statistics',
            section_key: 'about_mission',
            title: 'Empowering Organizations For a Sustainable Future',
            subtitle: 'Our Mission',
            description:
              'Helping organizations integrate sustainability into strategy, operations, and decision-making through expert consultancy, professional training, and practical climate solutions.',
            config: {
              backgroundColor: '#101010',
              textColor: '#FFFFFF',
              headingColor: '#FFFFFF',
              highlightWord: 'Sustainable Future',
              primaryImage: mUrl('sadia-1.webp'),
              primaryMediaId: mId('sadia-1.webp'),
              secondaryImage: mUrl('climantra-plant.webp'),
              secondaryMediaId: mId('climantra-plant.webp'),
              stats: [
                { value: 'GHG', label: 'GHG Accounting • Carbon Footprint • Net Zero Strategy' },
                { value: 'TCFD', label: 'Sustainability Roadmaps • Resource Efficiency • Climate Risk' },
                { value: 'IFRS', label: 'ESG Strategy • GRI • IFRS S1 & S2 • Sustainability Reports' },
                { value: 'CPD', label: 'ESG • Carbon Management • Corporate & Professional Training' },
              ],
            },
          },
          {
            section_type: 'image_gallery',
            section_key: 'about_gallery',
            title: 'Together For a More Sustainable Future',
            subtitle: 'Community Engagement',
            description:
              'At Climantra, our commitment extends beyond consultancy and training. We actively engage with communities through environmental awareness campaigns, tree plantation drives, clean-up initiatives, internships, volunteer programs, and sustainability education to inspire meaningful environmental action.',
            config: {
              backgroundColor: '#FFFFFF',
              columns: 3,
              images: [
                { url: mUrl('sadia-mission.webp'), mediaId: mId('sadia-mission.webp'), caption: 'Leadership & Vision' },
                { url: mUrl('climantra-tree-1.webp'), mediaId: mId('climantra-tree-1.webp'), caption: 'Tree Plantation Drive' },
                { url: mUrl('sadaf-plantation.webp'), mediaId: mId('sadaf-plantation.webp'), caption: 'Plantation Action' },
                { url: mUrl('sadia-1.webp'), mediaId: mId('sadia-1.webp'), caption: 'Sustainability Outreach' },
                { url: mUrl('awareness.webp'), mediaId: mId('awareness.webp'), caption: 'Community Awareness' },
                { url: mUrl('climantra-plant.webp'), mediaId: mId('climantra-plant.webp'), caption: 'Green Pakistan Initiatives' },
              ],
            },
          },
          {
            section_type: 'vision_mission',
            section_key: 'about_vision_mission',
            title: 'Love Nature, Save Nature, And Stay Close To Nature',
            subtitle: 'Vision & Mission',
            description:
              'At Climantra, we believe that sustainability is the foundation of a resilient and prosperous future. Through innovation, expertise, and strategic guidance, we help organizations address environmental challenges and transform them into opportunities for long-term growth.',
            config: {
              backgroundColor: '#294145',
              textColor: '#FFFFFF',
              headingColor: '#FFFFFF',
              secondParagraph:
                'Our commitment is to empower businesses and communities with practical solutions that promote climate resilience, resource efficiency, and responsible development, creating lasting value for present and future generations.',
              image: mUrl('sadia-mission.webp'),
              mediaId: mId('sadia-mission.webp'),
            },
          },
          {
            section_type: 'volunteer_grid',
            section_key: 'about_volunteers',
            title: 'Meet Our Volunteers',
            subtitle: 'Our Team',
            description:
              'Our team of dedicated professionals combines expertise, innovation, and passion to deliver impactful environmental solutions and lasting value.',
            config: { backgroundColor: '#FFFFFF', columns: 4, featuredOnly: true, limit: 4, buttonLabel: 'All Volunteers', buttonUrl: '/volunteers' },
          },
          {
            section_type: 'testimonials',
            section_key: 'about_testimonials',
            title: 'Driven by Expertise. Committed to Sustainability.',
            subtitle: 'Expert Insights',
            description:
              "Our team brings together expertise in sustainability, climate change, ESG, and environmental management to help organizations navigate today's environmental challenges.",
            config: { backgroundColor: '#F9F9F9', columns: 3, limit: 4, buttonLabel: 'View All Insights', buttonUrl: '/insights' },
          },
        ]
      );

      // --- PAGE 3: EXPERTS ---
      await createPageWithSections(
        {
          title: 'Experts',
          slug: 'experts',
          seo_title: 'Experts – Climantra | Environmental & Sustainability Consultants',
          seo_description: 'Meet Climantra’s global panel of environmental consultants, ISO lead auditors, ESIA specialists, HSE advisors, and legal policy experts.',
        },
        [
          {
            section_type: 'hero_banner',
            section_key: 'experts_banner',
            title: 'Experts',
            subtitle: 'Home > Expert Lists',
            description: '',
            config: {
              variant: 'page_banner',
              backgroundImage: mUrl('an-adult-man-helps-children-to-plant-a-tree-at-an-2022-11-07-09-46-06-utc-1.jpg'),
              backgroundMediaId: mId('an-adult-man-helps-children-to-plant-a-tree-at-an-2022-11-07-09-46-06-utc-1.jpg'),
            },
          },
          {
            section_type: 'experts_grid',
            section_key: 'experts_all',
            title: 'Meet Our Experts',
            subtitle: 'Our Team',
            description:
              'Our team of dedicated professionals combines expertise, innovation, and passion to deliver impactful environmental solutions and lasting value.',
            config: { backgroundColor: '#FFFFFF', columns: 4, featuredOnly: false, limit: 50 },
          },
          {
            section_type: 'cta',
            section_key: 'experts_programs',
            title: 'Join Our Programs',
            subtitle: 'Capacity Building',
            description: '',
            config: {
              variant: 'dual_cards',
              cards: [
                {
                  title: 'Join Our Volunteer Program',
                  backgroundImage: mUrl('group-of-volunteer-planting-2021-08-28-17-20-48-utc-1.jpg'),
                  backgroundMediaId: mId('group-of-volunteer-planting-2021-08-28-17-20-48-utc-1.jpg'),
                  items: ['Environmental Awareness Campaigns', 'Tree Plantation Drives', 'Community Clean-up Activities', 'Sustainability Events', 'Climate Action Initiatives'],
                  buttonLabel: 'Join Volunteer Program',
                  buttonUrl: 'https://forms.gle/8vd13uf4keFwrEm29',
                  isExternal: true,
                },
                {
                  title: 'Join Our Internship Program',
                  backgroundImage: mUrl('top-view-of-hands-holding-young-plant-2023-03-01-01-26-51-utc-1.jpg'),
                  backgroundMediaId: mId('top-view-of-hands-holding-young-plant-2023-03-01-01-26-51-utc-1.jpg'),
                  items: ['Practical Project Experience', 'ESG & Sustainability Exposure', 'Climate & Carbon Management', 'Professional Mentorship', 'Skill Development & Networking'],
                  buttonLabel: 'Apply for Internship',
                  buttonUrl: 'https://forms.gle/rdWxFq2y8JE4UvCA9',
                  isExternal: true,
                },
              ],
            },
          },
          {
            section_type: 'vision_mission',
            section_key: 'experts_vm',
            title: 'Love Nature, Save Nature, And Stay Close To Nature',
            subtitle: 'Vision & Mission',
            description:
              'At Climantra, we believe that sustainability is the foundation of a resilient and prosperous future. Through innovation, expertise, and strategic guidance, we help organizations address environmental challenges and transform them into opportunities for long-term growth.',
            config: {
              backgroundColor: '#294145',
              textColor: '#FFFFFF',
              headingColor: '#FFFFFF',
              secondParagraph:
                'Our commitment is to empower businesses and communities with practical solutions that promote climate resilience, resource efficiency, and responsible development.',
              image: mUrl('sadia-mission.webp'),
              mediaId: mId('sadia-mission.webp'),
            },
          },
        ]
      );

      // --- PAGE 4: VOLUNTEERS ---
      await createPageWithSections(
        {
          title: 'Volunteers',
          slug: 'volunteers',
          seo_title: 'Volunteers – Climantra | Community Climate Action Team',
          seo_description: 'Meet Climantra’s dedicated volunteers advancing environmental awareness, tree plantation drives, and grassroots climate action.',
        },
        [
          {
            section_type: 'hero_banner',
            section_key: 'volunteers_banner',
            title: 'Volunteers',
            subtitle: 'Home > Volunteer Lists',
            description: '',
            config: {
              variant: 'page_banner',
              backgroundImage: mUrl('group-of-volunteer-planting-2021-08-28-17-20-48-utc-1.jpg'),
              backgroundMediaId: mId('group-of-volunteer-planting-2021-08-28-17-20-48-utc-1.jpg'),
            },
          },
          {
            section_type: 'volunteer_grid',
            section_key: 'volunteers_all',
            title: 'Meet Our Volunteers',
            subtitle: 'Our Team',
            description:
              'Our team of dedicated professionals combines expertise, innovation, and passion to deliver impactful environmental solutions and lasting value.',
            config: { backgroundColor: '#FFFFFF', columns: 4, featuredOnly: false, limit: 50 },
          },
          {
            section_type: 'text_image',
            section_key: 'volunteers_cta',
            title: 'Become a Volunteer',
            subtitle: 'How We Help',
            description:
              'Join Climantra and become part of a mission-driven community dedicated to protecting the environment. Contribute your skills, time, and passion toward real sustainability and climate action projects.',
            config: {
              variant: 'volunteer_green_card',
              backgroundColor: '#6EA343',
              textColor: '#FFFFFF',
              buttonLabel: 'Join Us Now',
              buttonUrl: 'https://forms.gle/8vd13uf4keFwrEm29',
              isExternal: true,
              images: [
                { url: mUrl('asian-little-girl-is-planting-plants-in-the-house-2022-09-09-02-33-38-utc-1.jpg'), mediaId: mId('asian-little-girl-is-planting-plants-in-the-house-2022-09-09-02-33-38-utc-1.jpg') },
                { url: mUrl('sadaf-plantation.webp'), mediaId: mId('sadaf-plantation.webp') },
              ],
            },
          },
          {
            section_type: 'cta',
            section_key: 'volunteers_partner',
            title: 'Our Collaborated Partner',
            subtitle: 'Partnerships',
            description:
              'We proudly collaborate with organizations and stakeholders who share our commitment to sustainability, climate action, and responsible development.',
            config: {
              variant: 'collaboration_strip',
              backgroundColor: '#F4F9F0',
              buttonLabel: 'Partner With Us',
              buttonUrl: '/contact',
            },
          },
        ]
      );

      // --- PAGE 5: SERVICES ---
      await createPageWithSections(
        {
          title: 'Services',
          slug: 'services',
          seo_title: 'Services – Climantra | Sustainability & Environmental Consultancy',
          seo_description:
            'End-to-end sustainability and environmental consultancy: Carbon Management, ESG & IFRS Reporting, Climate Risk, CDP Assessments, Circular Economy, and Compliance Advisory.',
        },
        [
          {
            section_type: 'hero_banner',
            section_key: 'services_banner',
            title: 'Services',
            subtitle: 'Home > Sustainability & Environmental Consultancy',
            description: '',
            config: {
              variant: 'page_banner',
              backgroundImage: mUrl('beautiful-green-algae-on-the-lake-in-summer-flyin-2022-04-05-07-26-18-utc-1.jpg'),
              backgroundMediaId: mId('beautiful-green-algae-on-the-lake-in-summer-flyin-2022-04-05-07-26-18-utc-1.jpg'),
            },
          },
          {
            section_type: 'text_section',
            section_key: 'services_intro',
            title: 'End-to-End Sustainability & Environmental Consultancy',
            subtitle: 'What We Deliver',
            description:
              'At Climantra, we deliver end-to-end sustainability and environmental consultancy services designed to help organizations meet global standards and build a resilient future. Our expertise spans environmental compliance, ESG advisory, climate change management, circular economy solutions, and green building consultancy. We support clients with compliance assessments, regulatory gap analysis, ESG strategy development, carbon footprint analysis, net-zero planning, waste audits, and sustainable infrastructure design. By integrating science-based approaches with practical solutions, we enable businesses to reduce environmental risks, improve efficiency, and achieve long-term sustainability goals.',
            config: { backgroundColor: '#FFFFFF', alignment: 'center' },
          },
          {
            section_type: 'services_grid',
            section_key: 'services_all',
            title: 'Our Consultancy Services',
            subtitle: 'Services',
            description:
              'Helping organizations achieve sustainable growth through expert sustainability, climate, and ESG solutions tailored to their business needs.',
            config: { backgroundColor: '#F9F9F9', variant: 'cards', columns: 3, limit: 50 },
          },
          {
            section_type: 'cta',
            section_key: 'services_partner',
            title: 'Ready to Accelerate Your Sustainability Journey?',
            subtitle: 'Our Collaborated Partner',
            description:
              'We proudly collaborate with organizations and stakeholders who share our commitment to sustainability, climate action, and responsible development.',
            config: {
              variant: 'collaboration_strip',
              backgroundColor: '#F4F9F0',
              buttonLabel: 'Request Consultation',
              buttonUrl: '/contact',
            },
          },
        ]
      );

      // --- PAGE 6: TRAININGS ---
      await createPageWithSections(
        {
          title: 'Trainings',
          slug: 'trainings',
          seo_title: 'Trainings & Events – Climantra | Professional Sustainability Programs',
          seo_description:
            'Explore Climantra’s professional trainings in HSE Management Systems, IFRS S1 & S2 Sustainability Disclosures, CDP Reporting, and GHG Accounting.',
        },
        [
          {
            section_type: 'hero_banner',
            section_key: 'trainings_banner',
            title: 'Event Lists',
            subtitle: 'Home > Event Lists',
            description: '',
            config: {
              variant: 'page_banner',
              backgroundImage: mUrl('mom-and-son-planting-plant-together-in-garden-2022-09-27-00-42-28-utc-1.jpg'),
              backgroundMediaId: mId('mom-and-son-planting-plant-together-in-garden-2022-09-27-00-42-28-utc-1.jpg'),
            },
          },
          {
            section_type: 'training_grid',
            section_key: 'trainings_all',
            title: "We're On a Mission To Protect Our Beloved Environment!",
            subtitle: 'Helping Hands',
            description:
              'Climantra is dedicated to delivering innovative environmental solutions, empowering sustainable development, and driving meaningful climate action for a greener and more resilient future.',
            config: {
              backgroundColor: '#FFFFFF',
              columns: 3,
              limit: 50,
              showBrochureDownload: true,
              brochureUrl: mUrl('Climantra-Professional-Training-Programe_compressed.pdf'),
            },
          },
          {
            section_type: 'text_image',
            section_key: 'trainings_volunteer',
            title: 'Become a Volunteer',
            subtitle: 'How We Help',
            description:
              'Join Climantra and become part of a mission-driven community dedicated to protecting the environment. Contribute your skills, time, and passion toward real sustainability and climate action projects.',
            config: {
              variant: 'volunteer_green_card',
              backgroundColor: '#6EA343',
              textColor: '#FFFFFF',
              buttonLabel: 'Join Us Now',
              buttonUrl: 'https://forms.gle/8vd13uf4keFwrEm29',
              isExternal: true,
              images: [
                { url: mUrl('asian-little-girl-is-planting-plants-in-the-house-2022-09-09-02-33-38-utc-1.jpg'), mediaId: mId('asian-little-girl-is-planting-plants-in-the-house-2022-09-09-02-33-38-utc-1.jpg') },
              ],
            },
          },
          {
            section_type: 'cta',
            section_key: 'trainings_blog_collab',
            title: 'Our Latest Blogs',
            subtitle: 'Knowledge Sharing',
            description:
              'We proudly collaborate with our other website Planetflagship.com who share our commitment to sustainability, climate action, and responsible development.',
            config: {
              variant: 'collaboration_strip',
              backgroundColor: '#F4F9F0',
              buttonLabel: 'Visit Planetflagship.com',
              buttonUrl: 'https://planetflagship.com/',
              isExternal: true,
            },
          },
        ]
      );

      // --- PAGE 7: CONTACT ---
      await createPageWithSections(
        {
          title: 'Contact',
          slug: 'contact',
          seo_title: 'Contact Us – Climantra | Let’s Work Together',
          seo_description:
            'Contact Climantra in Lahore, Pakistan for sustainability training, environmental compliance support, ESG advisory, carbon accounting, and climate solutions.',
        },
        [
          {
            section_type: 'hero_banner',
            section_key: 'contact_banner',
            title: 'Contact Us',
            subtitle: "Home > Let's Work Together",
            description:
              'Whether you are seeking sustainability training, environmental compliance support, ESG advisory, climate solutions, or green building expertise, our team is ready to help.',
            config: {
              variant: 'page_banner',
              backgroundImage: mUrl('top-view-of-hands-holding-young-plant-2023-03-01-01-26-51-utc-1.jpg'),
              backgroundMediaId: mId('top-view-of-hands-holding-young-plant-2023-03-01-01-26-51-utc-1.jpg'),
            },
          },
          {
            section_type: 'contact_form',
            section_key: 'contact_main',
            title: 'How Can We Help?',
            subtitle: 'Touch With Us',
            description:
              'We provide expert environmental consultancy, practical sustainability solutions, and strategic guidance to help organizations reduce their impact, improve compliance, and build a cleaner, more sustainable future.',
            config: {
              variant: 'full_contact_page',
              showMap: true,
              mapEmbedUrl: 'https://maps.google.com/maps?q=Lahore%20Pakistan&t=m&z=10&output=embed&iwloc=near',
              sourcePage: 'contact',
            },
          },
        ]
      );

      // --- PAGE 8: OFFICIAL DOCUMENTS & DOWNLOADS ---
      await createPageWithSections(
        {
          title: 'Official Documents & Downloads',
          slug: 'official-documents-downloads',
          seo_title: 'Official Documents & Downloads – Climantra',
          seo_description: 'Download official Climantra brochures including the Climantra Professional Training Programme PDF.',
        },
        [
          {
            section_type: 'hero_banner',
            section_key: 'docs_banner',
            title: 'Official Documents & Downloads',
            subtitle: 'Home > Official Documents & Downloads',
            description: '',
            config: {
              variant: 'page_banner',
              backgroundImage: mUrl('a-dandelion-in-the-grass-is-illuminated-by-a-ray-o-2022-01-12-05-19-52-utc-1.jpg'),
              backgroundMediaId: mId('a-dandelion-in-the-grass-is-illuminated-by-a-ray-o-2022-01-12-05-19-52-utc-1.jpg'),
            },
          },
          {
            section_type: 'cta',
            section_key: 'docs_brochure',
            title: 'Climantra Professional Training Programme',
            subtitle: 'Official Brochure (PDF)',
            description:
              'Download the complete Climantra Professional Training Programme brochure covering HSE Management Systems, ESG & Sustainability Reporting, GHG Accounting, IFRS S1 & S2, and CDP Disclosures.',
            config: {
              variant: 'document_download',
              backgroundColor: '#FFFFFF',
              buttonLabel: 'Download PDF',
              buttonUrl: mUrl('Climantra-Professional-Training-Programe_compressed.pdf'),
              brochureMediaId: mId('Climantra-Professional-Training-Programe_compressed.pdf'),
              isExternal: true,
            },
          },
        ]
      );

      // --- PAGE 9: BLOG LISTING ---
      await createPageWithSections(
        {
          title: 'Blog',
          slug: 'blog',
          template: 'blog',
          seo_title: 'Blog & Articles – Climantra',
          seo_description: 'Read research articles, environmental education essays, ESG perspectives, and climate action updates from Climantra.',
        },
        [
          {
            section_type: 'hero_banner',
            section_key: 'blog_banner',
            title: 'Blog & Articles',
            subtitle: 'Home > News & Articles',
            description: 'Research, thought leadership, and practical perspectives on environmental education, climate action, and sustainability.',
            config: {
              variant: 'page_banner',
              backgroundImage: mUrl('teamwork-cleaning-and-recycling-with-black-woman-2023-02-15-00-38-12-utc.jpg'),
              backgroundMediaId: mId('teamwork-cleaning-and-recycling-with-black-woman-2023-02-15-00-38-12-utc.jpg'),
            },
          },
          {
            section_type: 'blog_grid',
            section_key: 'blog_listing_all',
            title: 'Latest Sustainability Articles',
            subtitle: 'Climantra Knowledge Hub',
            description: 'Explore peer-informed articles and collaboration updates.',
            config: { backgroundColor: '#FFFFFF', columns: 3, limit: 24, showFilters: true },
          },
        ]
      );

      // --- PAGE 10: INSIGHTS ---
      await createPageWithSections(
        {
          title: 'Insights',
          slug: 'insights',
          template: 'insights',
          seo_title: 'Expert Insights – Climantra',
          seo_description: 'Driven by expertise and committed to sustainability: insights from Climantra advisors, YouTube sessions, and sustainability publications.',
        },
        [
          {
            section_type: 'hero_banner',
            section_key: 'insights_banner',
            title: 'Expert Insights',
            subtitle: 'Home > Expert Insights',
            description: 'Driven by Expertise. Committed to Sustainability.',
            config: {
              variant: 'page_banner',
              backgroundImage: mUrl('beautiful-green-algae-on-the-lake-in-summer-flyin-2022-04-05-07-26-18-utc-1.jpg'),
              backgroundMediaId: mId('beautiful-green-algae-on-the-lake-in-summer-flyin-2022-04-05-07-26-18-utc-1.jpg'),
            },
          },
          {
            section_type: 'testimonials',
            section_key: 'insights_quotes',
            title: 'Driven by Expertise. Committed to Sustainability.',
            subtitle: 'Advisor Perspectives',
            description:
              "Our team brings together expertise in sustainability, climate change, ESG, and environmental management to help organizations navigate today's environmental challenges.",
            config: { backgroundColor: '#FFFFFF', columns: 2, limit: 20 },
          },
          {
            section_type: 'video_section',
            section_key: 'insights_videos',
            title: 'Featured Climantra Video Sessions',
            subtitle: 'Watch & Learn',
            description: 'Explore Climantra workshops, internship orientations, and ISO 14064 carbon accounting briefings.',
            config: {
              backgroundColor: '#F4F9F0',
              videos: [
                { title: 'Climantra Internship Program', embedUrl: 'https://www.youtube.com/embed/50s-aFTrpIU' },
                { title: 'ISO 14064 Fundamentals', embedUrl: 'https://www.youtube.com/embed/1t0v1nSrM34' },
              ],
            },
          },
          {
            section_type: 'blog_grid',
            section_key: 'insights_blogs',
            title: 'Published Research & Articles',
            subtitle: 'Reading Room',
            description: '',
            config: { backgroundColor: '#FFFFFF', columns: 3, limit: 6 },
          },
        ]
      );
    }
  });

  const stats = {
    media: (await queryGet('SELECT COUNT(*) AS c FROM media')).c,
    pages: (await queryGet('SELECT COUNT(*) AS c FROM pages')).c,
    sections: (await queryGet('SELECT COUNT(*) AS c FROM page_sections')).c,
    services: (await queryGet('SELECT COUNT(*) AS c FROM services')).c,
    experts: (await queryGet('SELECT COUNT(*) AS c FROM experts')).c,
    volunteers: (await queryGet('SELECT COUNT(*) AS c FROM volunteers')).c,
    trainings: (await queryGet('SELECT COUNT(*) AS c FROM trainings')).c,
    blogs: (await queryGet('SELECT COUNT(*) AS c FROM blogs')).c,
    testimonials: (await queryGet('SELECT COUNT(*) AS c FROM testimonials')).c,
    menus: (await queryGet('SELECT COUNT(*) AS c FROM menus')).c,
  };
  return stats;
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  seedDatabase()
    .then((stats) => {
      console.log('Climantra database seeded successfully:', stats);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
