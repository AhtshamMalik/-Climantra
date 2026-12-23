import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Leaf, PhoneCall } from 'lucide-react';
import OptimizedImage from '../../utils/imageHelper';

export function ActionButton({ label, url = '#', isExternal = false, className = 'climantra-btn' }) {
  if (!label) return null;
  const external = isExternal || /^https?:\/\//i.test(url) || url.endsWith('.pdf');
  if (external) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
        {label}
        <ArrowRight className="w-4 h-4" />
      </a>
    );
  }
  return (
    <Link to={url} className={className}>
      {label}
      <ArrowRight className="w-4 h-4" />
    </Link>
  );
}

export function SectionHeading({
  subtitle,
  title,
  description,
  align = 'center',
  dark = false,
  headingColor,
  highlightWords = [],
}) {
  const alignClass = align === 'left' ? 'text-left' : align === 'right' ? 'text-right' : 'text-center mx-auto';
  const baseColor = headingColor || (dark ? '#FFFFFF' : '#294145');

  const renderStyledTitle = (text) => {
    if (!text) return null;
    if (highlightWords?.length) {
      const escaped = highlightWords.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
      const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
      return parts.map((part, i) =>
        highlightWords.some((w) => w.toLowerCase() === part.toLowerCase()) ? (
          <span key={i} className="text-[#6EA343]">
            {part}
          </span>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      );
    }
    const words = text.split(' ');
    if (words.length <= 2) return text;
    const splitAt = Math.max(1, words.length - 1);
    return (
      <>
        {words.slice(0, splitAt).join(' ')}{' '}
        <span className="text-[#6EA343]">{words.slice(splitAt).join(' ')}</span>
      </>
    );
  };

  return (
    <div className={`max-w-3xl mb-10 ${alignClass}`}>
      {subtitle && (
        <div
          className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest mb-2.5 ${
            dark ? 'text-[#89C25B]' : 'text-[#294145]'
          }`}
        >
          <Leaf className="w-4 h-4 text-[#6EA343]" />
          <span>{subtitle}</span>
        </div>
      )}
      {title && (
        <h2
          className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-semibold capitalize leading-tight"
          style={{ color: baseColor }}
        >
          {renderStyledTitle(title)}
        </h2>
      )}
      {description && (
        <p className={`mt-4 text-[15px] leading-relaxed ${dark ? 'text-white/80' : 'text-[#666666]'}`}>
          {description}
        </p>
      )}
    </div>
  );
}

export function HeroBannerSection({ section }) {
  const cfg = section.config || {};
  const isBanner = cfg.variant === 'page_banner' || !Array.isArray(cfg.slides) || cfg.slides.length === 0;
  const slides = Array.isArray(cfg.slides) && cfg.slides.length ? cfg.slides : [];
  const [active, setActive] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState(() => new Set([0]));

  useEffect(() => {
    if (slides.length <= 1) return;
    const id = setInterval(() => {
      setActive((i) => {
        const next = (i + 1) % slides.length;
        setLoadedSlides((prev) => {
          if (prev.has(next)) return prev;
          const copy = new Set(prev);
          copy.add(next);
          return copy;
        });
        return next;
      });
    }, 7500);
    return () => clearInterval(id);
  }, [slides.length]);

  const goToSlide = (idx) => {
    const target = ((idx % slides.length) + slides.length) % slides.length;
    setLoadedSlides((prev) => {
      if (prev.has(target)) return prev;
      const copy = new Set(prev);
      copy.add(target);
      return copy;
    });
    setActive(target);
  };

  if (isBanner) {
    const bg = cfg.backgroundImage || '/uploads/original/a-dandelion-in-the-grass-is-illuminated-by-a-ray-o-2022-01-12-05-19-52-utc-1.jpg';
    return (
      <section className="relative h-[260px] md:h-[310px] flex items-center justify-center text-center overflow-hidden bg-[#101010]">
        <OptimizedImage
          src={bg}
          alt=""
          aria-hidden="true"
          variant="hero"
          sizes="100vw"
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#101010]/68" />
        <div className="relative z-10 climantra-container py-14">
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-[56px] font-semibold text-white capitalize">
            {section.title}
          </h1>
          {section.subtitle && (
            <p className="mt-3 text-sm sm:text-base font-medium text-[#A4D879] tracking-wide">
              {section.subtitle}
            </p>
          )}
          {section.description && (
            <p className="mt-3 max-w-2xl mx-auto text-sm sm:text-base text-white/85">
              {section.description}
            </p>
          )}
          {cfg.buttonLabel && (
            <div className="mt-6">
              <ActionButton label={cfg.buttonLabel} url={cfg.buttonUrl || '/contact'} />
            </div>
          )}
        </div>
      </section>
    );
  }

  const current = slides[active] || slides[0];
  return (
    <section className="relative h-[580px] sm:h-[620px] md:h-[680px] lg:h-[740px] flex items-center overflow-hidden bg-[#101010]">
      {slides.map((s, idx) => {
        if (!loadedSlides.has(idx)) return null;
        return (
          <OptimizedImage
            key={idx}
            src={s.backgroundImage}
            alt=""
            aria-hidden="true"
            variant="hero"
            sizes="100vw"
            loading={idx === 0 ? 'eager' : 'lazy'}
            decoding={idx === 0 ? 'sync' : 'async'}
            fetchPriority={idx === 0 ? 'high' : 'low'}
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
              idx === active ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />
        );
      })}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: cfg.overlayColor || 'rgba(16, 16, 16, 0.65)' }}
      />

      <div className="relative z-10 climantra-container py-16 md:py-24 pb-24 md:pb-32">
        <div key={active} className={`max-w-3xl text-white ${active > 0 ? 'hero-slide-fade' : ''}`}>
          {current.eyebrow && (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#6EA343]/25 border border-[#6EA343]/60 text-[#AEE483] text-xs sm:text-sm font-medium tracking-wider uppercase mb-5">
              <Leaf className="w-4 h-4" />
              <span>{current.eyebrow}</span>
            </div>
          )}
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-[60px] font-semibold leading-[1.16] text-white capitalize">
            {current.heading || section.title}
          </h1>
          {(current.description || section.description) && (
            <p className="mt-5 text-base sm:text-lg italic text-white/90 max-w-2xl leading-relaxed line-clamp-3">
              {current.description || section.description}
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <ActionButton
              label={current.buttonLabel || 'Get Started'}
              url={current.buttonUrl || '/services'}
              className="climantra-btn !px-7 !py-3.5 text-base shadow-lg hover:!bg-white hover:!text-[#6EA343]"
            />
            <Link
              to="/trainings"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[20px] border border-white/50 text-white hover:bg-white/10 text-sm font-medium transition-colors"
            >
              Explore Trainings
            </Link>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="mt-10 flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToSlide(active - 1)}
              aria-label="Previous Slide"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-[#6EA343] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className="p-2 flex items-center justify-center cursor-pointer"
                >
                  <span
                    className={`block h-2.5 rounded-full transition-all ${
                      idx === active ? 'w-8 bg-[#6EA343]' : 'w-2.5 bg-white/45 hover:bg-white/80'
                    }`}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => goToSlide(active + 1)}
              aria-label="Next Slide"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-[#6EA343] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export function TextSection({ section }) {
  const cfg = section.config || {};
  return (
    <section className="py-16 md:py-20" style={{ backgroundColor: cfg.backgroundColor || '#FFFFFF' }}>
      <div className="climantra-container">
        <SectionHeading
          subtitle={section.subtitle}
          title={section.title}
          align={cfg.alignment || 'center'}
          headingColor={cfg.headingColor}
        />
        {section.description && (
          <div
            className={`max-w-4xl text-[15.5px] leading-8 ${
              cfg.alignment === 'left' ? '' : 'mx-auto text-center'
            }`}
            style={{ color: cfg.textColor || '#555555' }}
          >
            {section.description.split('\n').map((p, i) => (
              <p key={i} className="mb-4 last:mb-0">
                {p}
              </p>
            ))}
          </div>
        )}
        {cfg.buttonLabel && (
          <div className={`mt-8 ${cfg.alignment === 'left' ? '' : 'text-center'}`}>
            <ActionButton label={cfg.buttonLabel} url={cfg.buttonUrl || '/contact'} />
          </div>
        )}
      </div>
    </section>
  );
}

export function ImageSection({ section }) {
  const cfg = section.config || {};
  return (
    <section className="py-14 md:py-20" style={{ backgroundColor: cfg.backgroundColor || '#FFFFFF' }}>
      <div className="climantra-container">
        {(section.title || section.subtitle) && (
          <SectionHeading subtitle={section.subtitle} title={section.title} description={section.description} />
        )}
        {cfg.image && (
          <div className="rounded-2xl overflow-hidden climantra-card-shadow">
            <OptimizedImage
              src={cfg.image}
              alt={cfg.alt || section.title || 'Climantra'}
              variant="full"
              sizes="(max-width: 1140px) 95vw, 1100px"
              className="w-full h-auto max-h-[540px] object-cover"
              loading="lazy"
            />
          </div>
        )}
      </div>
    </section>
  );
}

export function AboutSection({ section }) {
  const cfg = section.config || {};
  return (
    <section className="py-16 md:py-24 overflow-hidden" style={{ backgroundColor: cfg.backgroundColor || '#FFFFFF' }}>
      <div className="climantra-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left 2-Photo Collage */}
          <div className="lg:col-span-5 relative">
            <div className="grid grid-cols-12 gap-4 items-end">
              <div className="col-span-8 rounded-2xl overflow-hidden climantra-card-shadow">
                <OptimizedImage
                  src={cfg.primaryImage || '/uploads/original/sadia-1.webp'}
                  alt={section.title || 'Climantra Vision'}
                  variant="card"
                  sizes="(max-width: 640px) 60vw, 320px"
                  className="w-full h-[320px] sm:h-[380px] object-cover"
                  loading="lazy"
                />
              </div>
              <div className="col-span-4 space-y-4">
                <div className="rounded-2xl overflow-hidden climantra-card-shadow border-4 border-white">
                  <OptimizedImage
                    src={cfg.secondaryImage || '/uploads/original/climantra-tree-1.webp'}
                    alt="Climantra Plantation"
                    variant="card"
                    sizes="(max-width: 640px) 30vw, 160px"
                    className="w-full h-[210px] object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="rounded-2xl bg-[#6EA343] text-white p-4 text-center shadow-md">
                  <p className="font-heading text-2xl font-bold">ESG</p>
                  <p className="text-[11px] uppercase tracking-wider opacity-90">Impact Driven</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Vision Copy + CEO + Hotline */}
          <div className="lg:col-span-7">
            <SectionHeading
              subtitle={section.subtitle || 'Our Vision'}
              title={section.title}
              align="left"
              highlightWords={cfg.highlightWords || ['Sustainability', 'Impact']}
            />
            <p className="text-[15px] leading-relaxed text-[#666666] mb-7 -mt-4">
              {section.description}
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-6 pt-5 border-t border-gray-100">
              {cfg.ceoName && (
                <div className="flex items-center gap-3.5">
                  {cfg.ceoImage && (
                    <OptimizedImage
                      src={cfg.ceoImage}
                      alt={cfg.ceoName}
                      variant="logo"
                      width={56}
                      height={56}
                      className="w-14 h-14 rounded-full object-cover border-2 border-[#6EA343]"
                      loading="lazy"
                    />
                  )}
                  <div>
                    <p className="font-heading text-lg font-semibold text-[#294145]">{cfg.ceoName}</p>
                    <p className="text-xs text-[#6EA343] font-medium">Climantra Leadership</p>
                  </div>
                </div>
              )}

              {cfg.hotlinePhone && (
                <a
                  href={cfg.hotlineUrl || `tel:${cfg.hotlinePhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#F4F9F0] border border-[#6EA343]/30 hover:bg-[#6EA343] hover:text-white group transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-[#6EA343] text-white group-hover:bg-white group-hover:text-[#6EA343] flex items-center justify-center shrink-0 transition-colors">
                    <PhoneCall className="w-5 h-5" />
                  </span>
                  <span className="text-left">
                    <span className="block text-[11px] text-[#666666] group-hover:text-white/90">
                      {cfg.hotlineLabel || 'For any inquiries call the hotline:'}
                    </span>
                    <span className="block font-heading text-lg font-semibold text-[#294145] group-hover:text-white">
                      {cfg.hotlinePhone}
                    </span>
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function VisionMissionSection({ section }) {
  const cfg = section.config || {};
  return (
    <section
      className="py-16 md:py-24 relative overflow-hidden"
      style={{ backgroundColor: cfg.backgroundColor || '#294145', color: cfg.textColor || '#FFFFFF' }}
    >
      <div className="climantra-container relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <SectionHeading
              subtitle={section.subtitle || 'Vision & Mission'}
              title={section.title}
              align="left"
              dark
              highlightWords={['Love', 'Save']}
            />
            <p className="text-[15.5px] leading-relaxed text-white/85 -mt-4 mb-4">
              {section.description}
            </p>
            {cfg.secondParagraph && (
              <p className="text-[15.5px] leading-relaxed text-white/80 mb-7">
                {cfg.secondParagraph}
              </p>
            )}
            {cfg.buttonLabel && (
              <ActionButton
                label={cfg.buttonLabel}
                url={cfg.buttonUrl || '/about'}
                className="climantra-btn hover:!bg-white hover:!text-[#294145]"
              />
            )}
          </div>
          <div className="lg:col-span-5">
            {cfg.image && (
              <div className="rounded-2xl overflow-hidden shadow-2xl border-4 border-white/15">
                <OptimizedImage
                  src={cfg.image}
                  alt={section.title || 'Vision & Mission'}
                  variant="card"
                  sizes="(max-width: 1024px) 92vw, 440px"
                  className="w-full h-[340px] sm:h-[400px] object-cover"
                  loading="lazy"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function StatisticsSection({ section }) {
  const cfg = section.config || {};
  const stats = Array.isArray(cfg.stats) ? cfg.stats : [];
  return (
    <section
      className="py-16 md:py-24 relative overflow-hidden"
      style={{ backgroundColor: cfg.backgroundColor || '#101010', color: cfg.textColor || '#FFFFFF' }}
    >
      <div className="climantra-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <SectionHeading
              subtitle={section.subtitle || 'Time To Change'}
              title={section.title}
              description={section.description}
              align="left"
              dark
              highlightWords={cfg.highlightWord ? [cfg.highlightWord] : ['Sustainable Future']}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
              {stats.map((st, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-white/5 border border-white/10 p-5 hover:border-[#6EA343]/60 transition-colors"
                >
                  <p className="font-heading text-2xl sm:text-3xl font-bold text-[#6EA343] mb-1.5">
                    {st.value}
                  </p>
                  <p className="text-sm text-white/85 leading-snug">{st.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {cfg.primaryImage && (
              <div className="rounded-2xl overflow-hidden shadow-xl">
                <OptimizedImage
                  src={cfg.primaryImage}
                  alt="Climantra Impact"
                  variant="card"
                  sizes="(max-width: 1024px) 45vw, 220px"
                  className="w-full h-64 sm:h-72 object-cover"
                  loading="lazy"
                />
              </div>
            )}
            {cfg.secondaryImage && (
              <div className="rounded-2xl overflow-hidden shadow-xl mt-6">
                <OptimizedImage
                  src={cfg.secondaryImage}
                  alt="Climantra Sustainability"
                  variant="card"
                  sizes="(max-width: 1024px) 45vw, 220px"
                  className="w-full h-64 sm:h-72 object-cover"
                  loading="lazy"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function TextImageSection({ section }) {
  const cfg = section.config || {};
  const imgs = Array.isArray(cfg.images) && cfg.images.length ? cfg.images : cfg.image ? [{ url: cfg.image }] : [];
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (imgs.length <= 1) return;
    const t = setInterval(() => setSlideIdx((i) => (i + 1) % imgs.length), 5000);
    return () => clearInterval(t);
  }, [imgs.length]);

  if (cfg.variant === 'volunteer_green_card') {
    return (
      <section className="py-16 md:py-20 bg-white">
        <div className="climantra-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden climantra-card-shadow">
            <div className="lg:col-span-6 relative min-h-[300px] sm:min-h-[380px] bg-gray-900">
              {imgs.length > 0 && (
                <OptimizedImage
                  src={imgs[slideIdx]?.url}
                  alt={section.title || 'Become a Volunteer'}
                  variant="card"
                  sizes="(max-width: 1024px) 95vw, 550px"
                  className="w-full h-full object-cover absolute inset-0"
                  loading="lazy"
                />
              )}
              {imgs.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex z-10">
                  {imgs.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSlideIdx(i)}
                      aria-label={`Photo ${i + 1}`}
                      className="p-2 flex items-center justify-center cursor-pointer"
                    >
                      <span
                        className={`block h-2 rounded-full transition-all ${
                          i === slideIdx ? 'w-6 bg-[#6EA343]' : 'w-2 bg-white/70'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div
              className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center text-white"
              style={{ backgroundColor: cfg.backgroundColor || '#6EA343' }}
            >
              {section.subtitle && (
                <p className="text-xs uppercase tracking-widest font-semibold text-white/90 mb-2">
                  {section.subtitle}
                </p>
              )}
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-white mb-4">
                {section.title}
              </h2>
              <p className="text-[15px] leading-relaxed text-white/95 mb-7">{section.description}</p>
              {cfg.buttonLabel && (
                <div>
                  <ActionButton
                    label={cfg.buttonLabel}
                    url={cfg.buttonUrl || '/volunteers'}
                    isExternal={cfg.isExternal}
                    className="climantra-btn !bg-[#294145] hover:!bg-white hover:!text-[#294145]"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 md:py-20" style={{ backgroundColor: cfg.backgroundColor || '#FFFFFF' }}>
      <div className="climantra-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className={`lg:col-span-6 ${cfg.imagePosition === 'right' ? 'lg:order-1' : 'lg:order-2'}`}>
            <SectionHeading subtitle={section.subtitle} title={section.title} align="left" />
            <p className="text-[15px] leading-relaxed text-[#666666] -mt-4 mb-6">{section.description}</p>
            {cfg.buttonLabel && (
              <ActionButton label={cfg.buttonLabel} url={cfg.buttonUrl || '/contact'} isExternal={cfg.isExternal} />
            )}
          </div>
          <div className={`lg:col-span-6 ${cfg.imagePosition === 'right' ? 'lg:order-2' : 'lg:order-1'}`}>
            {imgs[0]?.url && (
              <div className="rounded-2xl overflow-hidden climantra-card-shadow">
                <OptimizedImage
                  src={imgs[0].url}
                  alt={section.title}
                  variant="card"
                  sizes="(max-width: 1024px) 95vw, 540px"
                  className="w-full h-[340px] object-cover"
                  loading="lazy"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
