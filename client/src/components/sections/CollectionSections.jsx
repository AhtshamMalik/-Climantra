import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Linkedin,
  MapPin,
  Quote,
  Search,
  Star,
  Users,
  X,
} from 'lucide-react';
import api from '../../services/api';
import OptimizedImage from '../../utils/imageHelper';
import { ActionButton, SectionHeading } from './HeroAndContentSections';

const PILLAR_ICONS = { Briefcase, GraduationCap, Users };

export function ServicesGridSection({ section, collections }) {
  const cfg = section.config || {};
  const preloaded = cfg.variant !== 'pillars_overlap' && Array.isArray(collections?.services)
    ? collections.services.slice(0, cfg.limit || 50)
    : null;
  const [services, setServices] = useState(preloaded || []);
  const [loading, setLoading] = useState(cfg.variant !== 'pillars_overlap' && !preloaded);

  useEffect(() => {
    if (cfg.variant === 'pillars_overlap') return;
    if (Array.isArray(collections?.services)) {
      setServices(collections.services.slice(0, cfg.limit || 50));
      setLoading(false);
      return;
    }
    let active = true;
    api
      .get(`/public/services?limit=${cfg.limit || 50}`)
      .then((res) => active && setServices(res.data || []))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [cfg.variant, cfg.limit, collections?.services]);

  // Overlapping 3-Pillar Strip right beneath the Hero Carousel
  if (cfg.variant === 'pillars_overlap') {
    const pillars = Array.isArray(cfg.pillars) ? cfg.pillars : [];
    return (
      <section className="relative z-20 -mt-16 md:-mt-24 pb-10">
        <div className="climantra-container">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pillars.map((p, idx) => {
              const Icon = PILLAR_ICONS[p.icon] || Briefcase;
              const isExt = p.isExternal || /^https?:\/\//.test(p.url || '') || (p.url || '').endsWith('.pdf');
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-7 climantra-card-shadow border-t-4 border-[#6EA343] flex flex-col justify-between hover:-translate-y-1 transition-transform"
                >
                  <div>
                    <div className="w-14 h-14 rounded-full bg-[#F4F9F0] text-[#6EA343] flex items-center justify-center mb-5">
                      <Icon className="w-7 h-7" />
                    </div>
                    <h2 className="font-heading text-2xl font-semibold text-[#294145] mb-4">{p.title}</h2>
                    <ul className="space-y-2 mb-6">
                      {(p.items || []).map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-[#555555]">
                          <CheckCircle2 className="w-4 h-4 text-[#6EA343] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {p.url &&
                    (isExt ? (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#6EA343] hover:text-[#294145]"
                      >
                        {p.buttonLabel || 'Learn More'}
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : (
                      <Link
                        to={p.url}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#6EA343] hover:text-[#294145]"
                      >
                        {p.buttonLabel || 'Learn More'} →
                      </Link>
                    ))}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 md:py-24" style={{ backgroundColor: cfg.backgroundColor || '#F9F9F9' }}>
      <div className="climantra-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <SectionHeading
              subtitle={section.subtitle || 'Services'}
              title={section.title || 'Our Consultancy Services'}
              description={section.description}
              align="left"
            />
          </div>
          {cfg.buttonLabel && (
            <div className="mb-10">
              <ActionButton label={cfg.buttonLabel} url={cfg.buttonUrl || '/services'} />
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 bg-gray-100 animate-pulse rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {services.map((srv) => (
              <article
                key={srv.id}
                className="bg-white rounded-2xl overflow-hidden climantra-card-shadow flex flex-col group hover:-translate-y-1 transition-all"
              >
                <div className="relative h-52 overflow-hidden bg-[#294145]">
                  {srv.featured_image_url && (
                    <OptimizedImage
                      src={srv.featured_image_url}
                      alt={srv.featured_image_alt || srv.title}
                      variant="card"
                      sizes="(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 355px"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  )}
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#6EA343] text-white text-xs font-medium">
                    {srv.category}
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="font-heading text-2xl font-semibold text-[#294145] mb-3 group-hover:text-[#6EA343] transition-colors">
                    {srv.title}
                  </h3>
                  {srv.short_description && (
                    <p className="text-sm text-[#666666] mb-4">{srv.short_description}</p>
                  )}
                  {Array.isArray(srv.features) && srv.features.length > 0 && (
                    <ul className="space-y-1.5 mb-5 flex-1">
                      {srv.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-[#555555]">
                          <CheckCircle2 className="w-4 h-4 text-[#6EA343] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-2">
                    <Link
                      to={`/contact?subject=${encodeURIComponent(srv.title)}`}
                      aria-label={`Request Advisory for ${srv.title}`}
                      className="text-sm font-semibold text-[#6EA343] hover:text-[#294145]"
                    >
                      Request Advisory →
                    </Link>
                    {srv.external_url && (
                      <a
                        href={srv.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#294145] hover:text-[#6EA343] inline-flex items-center gap-1"
                      >
                        Read Insight <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function ExpertsGridSection({ section, collections }) {
  const cfg = section.config || {};
  const preloaded = Array.isArray(collections?.experts)
    ? collections.experts.slice(0, cfg.limit || 50)
    : null;
  const [experts, setExperts] = useState(preloaded || []);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (Array.isArray(collections?.experts)) {
      setExperts(collections.experts.slice(0, cfg.limit || 50));
      return;
    }
    let active = true;
    const params = new URLSearchParams({
      limit: String(cfg.limit || 50),
      ...(cfg.featuredOnly ? { featured: '1' } : {}),
    });
    api
      .get(`/public/experts?${params.toString()}`)
      .then((res) => active && setExperts(res.data || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cfg.featuredOnly, cfg.limit, collections?.experts]);

  return (
    <section className="py-16 md:py-24" style={{ backgroundColor: cfg.backgroundColor || '#FFFFFF' }}>
      <div className="climantra-container">
        <SectionHeading
          subtitle={section.subtitle || 'Our Team'}
          title={section.title || 'Meet Our Experts'}
          description={section.description}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {experts.map((ex) => (
            <div
              key={ex.id}
              className="bg-white rounded-2xl overflow-hidden climantra-card-shadow group flex flex-col hover:-translate-y-1 transition-all"
            >
              <div className="relative h-64 bg-[#EDF3F8] overflow-hidden">
                {ex.profile_image_url ? (
                  <OptimizedImage
                    src={ex.profile_image_url}
                    alt={ex.full_name}
                    variant="card"
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 265px"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-heading text-4xl text-[#294145]">
                    {ex.full_name?.[0]}
                  </div>
                )}
                {ex.social_links?.linkedin && (
                  <a
                    href={ex.social_links.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${ex.full_name} LinkedIn`}
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-[#294145] hover:bg-[#6EA343] hover:text-white flex items-center justify-center shadow transition-colors"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                )}
              </div>
              <div className="p-5 text-center flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-heading text-xl font-semibold text-[#294145] uppercase tracking-wide">
                    {ex.full_name}
                  </h3>
                  <p className="text-xs font-medium text-[#6EA343] mt-1.5 leading-snug">{ex.designation}</p>
                  {ex.location && (
                    <p className="text-xs text-[#666666] mt-1 inline-flex items-center justify-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#6EA343]" />
                      {ex.location}
                    </p>
                  )}
                </div>
                {ex.biography && (
                  <button
                    type="button"
                    onClick={() => setSelected(ex)}
                    className="mt-4 text-xs font-semibold text-[#294145] hover:text-[#6EA343] underline underline-offset-4 cursor-pointer"
                  >
                    View Profile
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {cfg.buttonLabel && (
          <div className="mt-10 text-center">
            <ActionButton label={cfg.buttonLabel} url={cfg.buttonUrl || '/experts'} />
          </div>
        )}
      </div>

      {/* Expert Profile Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 relative shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-4 mb-5">
              {selected.profile_image_url && (
                <OptimizedImage
                  src={selected.profile_image_url}
                  alt={selected.full_name}
                  variant="logo"
                  width={80}
                  height={80}
                  className="w-20 h-20 rounded-full object-cover object-top border-2 border-[#6EA343]"
                />
              )}
              <div>
                <h3 className="font-heading text-2xl text-[#294145]">{selected.full_name}</h3>
                <p className="text-sm text-[#6EA343] font-medium">{selected.designation}</p>
                {selected.location && <p className="text-xs text-[#666666] mt-0.5">{selected.location}</p>}
              </div>
            </div>
            <p className="text-sm text-[#555555] leading-relaxed mb-4">{selected.biography}</p>
            {selected.expertise && (
              <div className="mb-4">
                <p className="text-xs font-semibold uppercase text-[#294145] mb-1">Key Expertise</p>
                <p className="text-sm text-[#666666]">{selected.expertise}</p>
              </div>
            )}
            {selected.social_links?.linkedin && (
              <a
                href={selected.social_links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="climantra-btn !py-2 !px-4 text-xs"
              >
                <Linkedin className="w-4 h-4" /> Connect on LinkedIn
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function VolunteerGridSection({ section, collections }) {
  const cfg = section.config || {};
  const preloaded = Array.isArray(collections?.volunteers)
    ? collections.volunteers.slice(0, cfg.limit || 50)
    : null;
  const [volunteers, setVolunteers] = useState(preloaded || []);

  useEffect(() => {
    if (Array.isArray(collections?.volunteers)) {
      setVolunteers(collections.volunteers.slice(0, cfg.limit || 50));
      return;
    }
    let active = true;
    const params = new URLSearchParams({
      limit: String(cfg.limit || 50),
      ...(cfg.featuredOnly ? { featured: '1' } : {}),
    });
    api
      .get(`/public/volunteers?${params.toString()}`)
      .then((res) => active && setVolunteers(res.data || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cfg.featuredOnly, cfg.limit, collections?.volunteers]);

  return (
    <section className="py-16 md:py-24" style={{ backgroundColor: cfg.backgroundColor || '#FFFFFF' }}>
      <div className="climantra-container">
        <SectionHeading
          subtitle={section.subtitle || 'Our Team'}
          title={section.title || 'Meet Our Volunteers'}
          description={section.description}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {volunteers.map((vol) => (
            <div
              key={vol.id}
              className="bg-white rounded-2xl overflow-hidden climantra-card-shadow group text-center hover:-translate-y-1 transition-all"
            >
              <div className="h-64 bg-[#F4F9F0] overflow-hidden">
                {vol.profile_image_url ? (
                  <OptimizedImage
                    src={vol.profile_image_url}
                    alt={vol.name}
                    variant="card"
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 265px"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-heading text-4xl text-[#294145]">
                    {vol.name?.[0]}
                  </div>
                )}
              </div>
              <div className="p-5">
                <h3 className="font-heading text-xl font-semibold text-[#294145] uppercase">{vol.name}</h3>
                <p className="text-xs font-semibold text-[#6EA343] mt-1">{vol.position || 'Volunteer'}</p>
                {vol.description && <p className="text-xs text-[#666666] mt-2 line-clamp-2">{vol.description}</p>}
              </div>
            </div>
          ))}
        </div>
        {cfg.buttonLabel && (
          <div className="mt-10 text-center">
            <ActionButton label={cfg.buttonLabel} url={cfg.buttonUrl || '/volunteers'} />
          </div>
        )}
      </div>
    </section>
  );
}

export function TrainingGridSection({ section, collections }) {
  const cfg = section.config || {};
  const preloaded = Array.isArray(collections?.trainings)
    ? collections.trainings.slice(0, cfg.limit || 50)
    : null;
  const [trainings, setTrainings] = useState(preloaded || []);

  useEffect(() => {
    if (Array.isArray(collections?.trainings)) {
      setTrainings(collections.trainings.slice(0, cfg.limit || 50));
      return;
    }
    let active = true;
    api
      .get(`/public/trainings?limit=${cfg.limit || 50}`)
      .then((res) => active && setTrainings(res.data || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cfg.limit, collections?.trainings]);

  return (
    <section className="py-16 md:py-24" style={{ backgroundColor: cfg.backgroundColor || '#F9F9F9' }}>
      <div className="climantra-container">
        <SectionHeading
          subtitle={section.subtitle || 'Helping Hands'}
          title={section.title}
          description={section.description}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {trainings.map((tr) => (
            <article
              key={tr.id}
              className="bg-white rounded-2xl overflow-hidden climantra-card-shadow flex flex-col hover:-translate-y-1 transition-all"
            >
              <div className="relative h-52 bg-[#294145] overflow-hidden">
                {tr.featured_image_url && (
                  <OptimizedImage
                    src={tr.featured_image_url}
                    alt={tr.title}
                    variant="card"
                    sizes="(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 355px"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                )}
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#6EA343] text-white text-xs font-medium">
                  {tr.category}
                </span>
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <h3 className="font-heading text-xl font-semibold text-[#294145] leading-snug mb-3">
                  {tr.title}
                </h3>
                <p className="text-sm text-[#666666] mb-5 flex-1">{tr.description}</p>
                <div className="space-y-2 text-xs text-[#294145] bg-[#F4F9F0] rounded-xl p-3.5 mb-5">
                  {tr.schedule_text && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#6EA343] shrink-0" />
                      <span className="font-medium">{tr.schedule_text}</span>
                    </div>
                  )}
                  {tr.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#6EA343] shrink-0" />
                      <span>{tr.location}</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {tr.registration_url && (
                    <a
                      href={tr.registration_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="climantra-btn !py-2.5 !px-5 text-sm flex-1"
                    >
                      Join Event
                    </a>
                  )}
                  {tr.brochure_url && (
                    <a
                      href={tr.brochure_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="climantra-btn-outline !py-2 !px-4 text-xs"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        {cfg.buttonLabel && (
          <div className="mt-10 text-center">
            <ActionButton label={cfg.buttonLabel} url={cfg.buttonUrl || '/trainings'} />
          </div>
        )}
      </div>
    </section>
  );
}

export function BlogGridSection({ section, collections }) {
  const cfg = section.config || {};
  const preloaded = collections?.blogs || null;
  const [data, setData] = useState(
    preloaded || { items: [], categories: [], tags: [], totalPages: 1, page: 1 }
  );
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [tag, setTag] = useState('');

  useEffect(() => {
    const hasFilter = Boolean(search || category || tag);
    if (!hasFilter && collections?.blogs) {
      setData(collections.blogs);
      return;
    }
    let active = true;
    const params = new URLSearchParams({ limit: String(cfg.limit || 12) });
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    if (tag) params.set('tag', tag);
    api
      .get(`/public/blogs?${params.toString()}`)
      .then((res) => active && setData(res.data || { items: [], categories: [], tags: [] }))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cfg.limit, search, category, tag, collections?.blogs]);

  return (
    <section className="py-16 md:py-24" style={{ backgroundColor: cfg.backgroundColor || '#FFFFFF' }}>
      <div className="climantra-container">
        <SectionHeading
          subtitle={section.subtitle || 'Our Blogs'}
          title={section.title || 'Recent Posts and Updates'}
          description={section.description}
        />

        {cfg.showFilters && (
          <div className="mb-8 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-[#F4F9F0] p-4 rounded-2xl">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search articles..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-gray-200 text-sm focus:outline-none focus:border-[#6EA343]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setCategory('');
                  setTag('');
                }}
                className={`px-4 py-2 rounded-full text-xs font-medium cursor-pointer ${
                  !category && !tag ? 'bg-[#6EA343] text-white' : 'bg-white text-[#294145] hover:bg-gray-100'
                }`}
              >
                All
              </button>
              {(data.categories || []).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.slug === category ? '' : c.slug)}
                  className={`px-4 py-2 rounded-full text-xs font-medium cursor-pointer ${
                    category === c.slug ? 'bg-[#6EA343] text-white' : 'bg-white text-[#294145] hover:bg-gray-100'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {data.items?.length === 0 ? (
          <div className="text-center py-12 bg-[#F9F9F9] rounded-2xl">
            <FileText className="w-10 h-10 text-gray-400 mx-auto mb-3" />
            <p className="text-sm text-[#666666]">No articles match your filter yet.</p>
          </div>
        ) : (
          <div className={`grid grid-cols-1 md:grid-cols-2 ${cfg.columns === 2 ? '' : 'lg:grid-cols-3'} gap-7`}>
            {data.items.map((post) => (
              <article
                key={post.id}
                className="bg-white rounded-2xl overflow-hidden climantra-card-shadow flex flex-col hover:-translate-y-1 transition-all"
              >
                <Link to={`/blog/${post.slug}`} className="block h-52 bg-[#294145] overflow-hidden relative">
                  {post.featured_image_url && (
                    <OptimizedImage
                      src={post.featured_image_url}
                      alt={post.title}
                      variant="card"
                      sizes="(max-width: 768px) 92vw, 520px"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  )}
                  {post.category_name && (
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#6EA343] text-white text-xs font-medium">
                      {post.category_name}
                    </span>
                  )}
                </Link>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="text-xs text-[#6EA343] font-medium mb-2 flex items-center gap-3">
                    <span>{post.publish_date ? new Date(post.publish_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Published'}</span>
                    <span>•</span>
                    <span>{post.author_name}</span>
                  </div>
                  <Link to={`/blog/${post.slug}`}>
                    <h3 className="font-heading text-2xl font-semibold text-[#294145] hover:text-[#6EA343] transition-colors mb-3">
                      {post.title}
                    </h3>
                  </Link>
                  <p className="text-sm text-[#666666] mb-5 line-clamp-3 flex-1">{post.excerpt}</p>
                  <Link
                    to={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#6EA343] hover:text-[#294145]"
                  >
                    Continue Reading →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {cfg.buttonLabel && (
          <div className="mt-10 text-center">
            <ActionButton label={cfg.buttonLabel} url={cfg.buttonUrl || '/blog'} />
          </div>
        )}
      </div>
    </section>
  );
}

export function TestimonialsSection({ section, collections }) {
  const cfg = section.config || {};
  const preloaded = Array.isArray(collections?.testimonials)
    ? collections.testimonials.slice(0, cfg.limit || 20)
    : null;
  const [items, setItems] = useState(preloaded || []);

  useEffect(() => {
    if (Array.isArray(collections?.testimonials)) {
      setItems(collections.testimonials.slice(0, cfg.limit || 20));
      return;
    }
    let active = true;
    api
      .get(`/public/testimonials?limit=${cfg.limit || 20}`)
      .then((res) => active && setItems(res.data || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cfg.limit, collections?.testimonials]);

  return (
    <section className="py-16 md:py-24" style={{ backgroundColor: cfg.backgroundColor || '#FFFFFF' }}>
      <div className="climantra-container">
        <SectionHeading
          subtitle={section.subtitle || 'Experts Insights'}
          title={section.title || 'Driven by Expertise. Committed to Sustainability.'}
          description={section.description}
        />

        <div className={`grid grid-cols-1 md:grid-cols-2 ${cfg.columns === 2 ? '' : 'lg:grid-cols-3'} gap-7`}>
          {items.map((ts) => (
            <div
              key={ts.id}
              className="bg-white rounded-2xl p-7 climantra-card-shadow border border-gray-100 flex flex-col justify-between relative"
            >
              <div>
                <Quote className="w-9 h-9 text-[#6EA343]/25 mb-3" />
                <p className="text-sm sm:text-[15px] italic text-[#555555] leading-relaxed mb-6">
                  "{ts.content}"
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1 mb-3">
                  {Array.from({ length: ts.rating || 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-[#6EA343] text-[#6EA343]" />
                  ))}
                </div>
                <div className="flex items-center gap-3.5 pt-3 border-t border-gray-100">
                  {ts.profile_image_url ? (
                    <OptimizedImage
                      src={ts.profile_image_url}
                      alt={ts.client_name}
                      variant="logo"
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-full object-cover object-top border-2 border-[#6EA343]"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#F4F9F0] text-[#294145] flex items-center justify-center font-heading text-lg">
                      {ts.client_name?.[0]}
                    </div>
                  )}
                  <div>
                    <p className="font-heading text-lg font-semibold text-[#294145]">{ts.client_name}</p>
                    <p className="text-xs text-[#6EA343]">{ts.designation}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {cfg.buttonLabel && (
          <div className="mt-10 text-center">
            <ActionButton label={cfg.buttonLabel} url={cfg.buttonUrl || '/insights'} />
          </div>
        )}
      </div>
    </section>
  );
}
