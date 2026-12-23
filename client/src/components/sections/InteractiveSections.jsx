import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Download, FileText, Mail, MapPin, Phone, Play, Send, X } from 'lucide-react';
import api from '../../services/api';
import { useSite } from '../../context/SiteContext';
import OptimizedImage from '../../utils/imageHelper';
import { ActionButton, SectionHeading } from './HeroAndContentSections';

export function ImageGallerySection({ section }) {
  const cfg = section.config || {};
  const images = Array.isArray(cfg.images) ? cfg.images : [];
  const [lightbox, setLightbox] = useState(null);

  return (
    <section className="py-16 md:py-24" style={{ backgroundColor: cfg.backgroundColor || '#FFFFFF' }}>
      <div className="climantra-container">
        <SectionHeading
          subtitle={section.subtitle || 'Community Engagement'}
          title={section.title || 'Together For a More Sustainable Future'}
          description={section.description}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setLightbox(img)}
              className="group relative rounded-2xl overflow-hidden climantra-card-shadow h-64 text-left cursor-pointer"
            >
              <OptimizedImage
                src={img.url}
                alt={img.caption ? '' : `Climantra gallery ${idx + 1}`}
                variant="card"
                sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 360px"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              {img.caption && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4">
                  <p className="text-white text-sm font-medium">{img.caption}</p>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close lightbox"
              className="absolute -top-11 right-0 w-9 h-9 rounded-full bg-white/20 hover:bg-white text-white hover:text-black flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <OptimizedImage
              src={lightbox.url}
              alt={lightbox.caption || ''}
              variant="full"
              sizes="90vw"
              loading="eager"
              className="w-full max-h-[82vh] object-contain rounded-xl"
            />
            {lightbox.caption && <p className="text-center text-white/90 text-sm mt-3">{lightbox.caption}</p>}
          </div>
        </div>
      )}
    </section>
  );
}

function extractYouTubeId(url = '') {
  const m = String(url).match(/(?:youtube\.com\/(?:embed\/|watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function LiteVideoCard({ video, index }) {
  const [activated, setActivated] = useState(false);
  const ytId = extractYouTubeId(video.embedUrl);
  const title = video.title || `Climantra Video ${index + 1}`;
  const autoplaySrc = video.embedUrl
    ? `${video.embedUrl}${video.embedUrl.includes('?') ? '&' : '?'}autoplay=1&rel=0`
    : '';

  return (
    <div className="bg-white rounded-2xl overflow-hidden climantra-card-shadow">
      <div className="aspect-video bg-[#101010] relative overflow-hidden">
        {activated || !ytId ? (
          <iframe
            src={activated ? autoplaySrc : video.embedUrl}
            title={title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        ) : (
          <button
            type="button"
            onClick={() => setActivated(true)}
            aria-label={`Play video: ${title}`}
            className="w-full h-full relative group cursor-pointer block"
          >
            <img
              src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`}
              alt=""
              width={480}
              height={360}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <span className="absolute inset-0 bg-black/35 group-hover:bg-black/25 transition-colors flex items-center justify-center">
              <span className="w-16 h-16 rounded-full bg-[#6EA343] group-hover:bg-[#294145] text-white shadow-xl flex items-center justify-center transition-colors">
                <Play className="w-7 h-7 fill-current ml-1" />
              </span>
            </span>
          </button>
        )}
      </div>
      {video.title && (
        <div className="p-4">
          <h3 className="font-heading text-lg text-[#294145]">{video.title}</h3>
        </div>
      )}
    </div>
  );
}

export function VideoSection({ section }) {
  const cfg = section.config || {};
  const videos = Array.isArray(cfg.videos) ? cfg.videos : [];
  return (
    <section className="py-16 md:py-24" style={{ backgroundColor: cfg.backgroundColor || '#F4F9F0' }}>
      <div className="climantra-container">
        <SectionHeading
          subtitle={section.subtitle || 'Watch & Learn'}
          title={section.title || 'Get Involved Today'}
          description={section.description}
        />
        <div className={`grid grid-cols-1 ${videos.length > 1 ? 'md:grid-cols-2' : 'max-w-3xl mx-auto'} gap-7`}>
          {videos.map((v, idx) => (
            <LiteVideoCard key={idx} video={v} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function CtaSection({ section }) {
  const cfg = section.config || {};

  // Dual Dark Program Cards (Volunteer + Internship)
  if (cfg.variant === 'dual_cards' && Array.isArray(cfg.cards)) {
    return (
      <section className="py-12 md:py-16 bg-white">
        <div className="climantra-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {cfg.cards.map((card, idx) => (
              <div
                key={idx}
                className="relative rounded-3xl overflow-hidden min-h-[340px] flex items-end p-8 sm:p-10 text-white shadow-xl bg-[#294145]"
              >
                {card.backgroundImage && (
                  <OptimizedImage
                    src={card.backgroundImage}
                    alt=""
                    aria-hidden="true"
                    variant="card"
                    sizes="(max-width: 1024px) 92vw, 550px"
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#101010]/92 via-[#294145]/75 to-[#101010]/45" />
                <div className="relative z-10 w-full">
                  <h3 className="font-heading text-3xl font-semibold text-white mb-4">{card.title}</h3>
                  <ul className="space-y-1.5 mb-6">
                    {(card.items || []).map((item, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-white/90">
                        <CheckCircle2 className="w-4 h-4 text-[#6EA343] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <ActionButton
                    label={card.buttonLabel || 'Apply Now'}
                    url={card.buttonUrl || '/contact'}
                    isExternal={card.isExternal}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Official Document Download Card
  if (cfg.variant === 'document_download') {
    return (
      <section className="py-16 md:py-24 bg-white">
        <div className="climantra-container max-w-3xl">
          <div className="bg-[#F4F9F0] border border-[#6EA343]/30 rounded-3xl p-8 sm:p-12 text-center climantra-card-shadow">
            <div className="w-16 h-16 rounded-2xl bg-[#6EA343] text-white flex items-center justify-center mx-auto mb-5">
              <FileText className="w-8 h-8" />
            </div>
            {section.subtitle && (
              <p className="text-xs font-semibold uppercase tracking-widest text-[#6EA343] mb-2">{section.subtitle}</p>
            )}
            <h2 className="font-heading text-3xl sm:text-4xl text-[#294145] mb-4">{section.title}</h2>
            <p className="text-[15px] text-[#555555] leading-relaxed mb-8">{section.description}</p>
            <a
              href={cfg.buttonUrl || '/uploads/original/Climantra-Professional-Training-Programe_compressed.pdf'}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="climantra-btn !px-8 !py-3.5 text-base"
            >
              <Download className="w-5 h-5" />
              {cfg.buttonLabel || 'Download PDF'}
            </a>
          </div>
        </div>
      </section>
    );
  }

  // Collaboration Strip / Standard CTA
  return (
    <section
      className="py-14 md:py-16"
      style={{ backgroundColor: cfg.backgroundColor || '#F4F9F0', color: cfg.textColor || '#294145' }}
    >
      <div className="climantra-container">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 text-center lg:text-left">
          <div className="max-w-2xl">
            {section.subtitle && (
              <p className="text-xs font-semibold uppercase tracking-widest text-[#6EA343] mb-1.5">
                {section.subtitle}
              </p>
            )}
            <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-[#294145]">{section.title}</h2>
            {section.description && <p className="mt-2.5 text-[15px] text-[#555555]">{section.description}</p>}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            {cfg.buttonLabel && (
              <ActionButton label={cfg.buttonLabel} url={cfg.buttonUrl || '/contact'} isExternal={cfg.isExternal} />
            )}
            {cfg.secondaryButtonLabel && (
              <ActionButton
                label={cfg.secondaryButtonLabel}
                url={cfg.secondaryButtonUrl || '/blog'}
                className="climantra-btn-outline"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

const EMPTY_FORM = { full_name: '', email: '', phone: '', subject: '', message: '', website: '' };

function validateContactForm(values) {
  const errs = {};
  if (!values.full_name || values.full_name.trim().length < 2) {
    errs.full_name = 'Please enter your full name';
  }
  if (!values.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errs.email = 'Please enter a valid email address';
  }
  if (!values.message || values.message.trim().length < 5) {
    errs.message = 'Please write at least 5 characters';
  }
  return errs;
}

export function ContactFormSection({ section }) {
  const cfg = section.config || {};
  const { settings } = useSite();
  const contact = settings?.contact || {};
  const [searchParams] = useSearchParams();
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  useEffect(() => {
    const subj = searchParams.get('subject');
    if (subj) setValues((v) => ({ ...v, subject: subj }));
  }, [searchParams]);

  const handleChange = (field) => (e) => {
    const val = e.target.value;
    setValues((v) => ({ ...v, [field]: val }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validateContactForm(values);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setStatusMsg(null);
    setIsSubmitting(true);
    try {
      const res = await api.post('/public/contact', {
        ...values,
        source_page: cfg.sourcePage || 'contact',
      });
      setStatusMsg({ type: 'success', text: res.message || 'Message sent successfully!' });
      setValues(EMPTY_FORM);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Could not submit form. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderForm = () => (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {/* Honeypot field hidden from human users */}
      <input
        type="text"
        value={values.website}
        onChange={handleChange('website')}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#294145] mb-1">Full Name *</label>
          <input
            type="text"
            value={values.full_name}
            onChange={handleChange('full_name')}
            placeholder="Your Full Name"
            className="w-full rounded-[20px] border border-gray-200 bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#6EA343]"
          />
          {errors.full_name && <p className="text-xs text-red-600 mt-1">{errors.full_name}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#294145] mb-1">Phone No.</label>
          <input
            type="text"
            value={values.phone}
            onChange={handleChange('phone')}
            placeholder="+92 300 0000000"
            className="w-full rounded-[20px] border border-gray-200 bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#6EA343]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#294145] mb-1">Email Address *</label>
          <input
            type="email"
            value={values.email}
            onChange={handleChange('email')}
            placeholder="you@organization.com"
            className="w-full rounded-[20px] border border-gray-200 bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#6EA343]"
          />
          {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#294145] mb-1">Subject</label>
          <input
            type="text"
            value={values.subject}
            onChange={handleChange('subject')}
            placeholder="ESG Advisory / Training / Inquiry"
            className="w-full rounded-[20px] border border-gray-200 bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#6EA343]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#294145] mb-1">Message *</label>
        <textarea
          rows={4}
          value={values.message}
          onChange={handleChange('message')}
          placeholder="Tell us about your sustainability goals or questions..."
          className="w-full rounded-[20px] border border-gray-200 bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#6EA343]"
        />
        {errors.message && <p className="text-xs text-red-600 mt-1">{errors.message}</p>}
      </div>

      <button type="submit" disabled={isSubmitting} className="climantra-btn w-full sm:w-auto disabled:opacity-60">
        <Send className="w-4 h-4" />
        {isSubmitting ? 'Sending Message...' : 'Send Message'}
      </button>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl text-sm ${
            statusMsg.type === 'success'
              ? 'bg-[#F4F9F0] text-[#286E2D] border border-[#6EA343]/40'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {statusMsg.text}
        </div>
      )}
    </form>
  );

  // Full Contact Page Layout (Map + 3 Green Info Cards + Form)
  if (cfg.variant === 'full_contact_page') {
    const mapUrl = cfg.mapEmbedUrl || contact.googleMapsUrl;
    return (
      <section className="bg-white">
        {cfg.showMap !== false && mapUrl && (
          <div className="w-full h-[340px] md:h-[400px] border-b border-gray-100">
            <iframe
              src={mapUrl}
              title="Climantra Location Map — Lahore, Pakistan"
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}

        <div className="climantra-container py-16 md:py-24">
          <SectionHeading
            subtitle={section.subtitle || 'Touch With Us'}
            title={section.title || 'How Can We Help?'}
            description={section.description}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
            <div className="bg-white rounded-2xl p-6 climantra-card-shadow flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#6EA343] text-white flex items-center justify-center shrink-0">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-heading text-xl text-[#294145]">Location</h3>
                <p className="text-sm text-[#666666]">{contact.address || 'Lahore, Pakistan'}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 climantra-card-shadow flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#6EA343] text-white flex items-center justify-center shrink-0">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-heading text-xl text-[#294145]">Email Address</h3>
                <a href={`mailto:${contact.email || 'info@climantra.com'}`} className="text-sm text-[#666666] hover:text-[#6EA343]">
                  {contact.email || 'info@climantra.com'}
                </a>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 climantra-card-shadow flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#6EA343] text-white flex items-center justify-center shrink-0">
                <Phone className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-heading text-xl text-[#294145]">Contact No.</h3>
                <div className="text-sm text-[#666666] space-y-0.5">
                  {contact.secondaryPhone && <p>{contact.secondaryPhone}</p>}
                  <a href={contact.whatsappUrl || `tel:${contact.phone}`} target="_blank" rel="noopener noreferrer" className="hover:text-[#6EA343] block">
                    {contact.phone || '+92 306 8638133'}
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-3xl mx-auto bg-[#F9F9F9] rounded-3xl p-7 sm:p-10 climantra-card-shadow">
            <h3 className="font-heading text-2xl sm:text-3xl text-[#294145] mb-6">Send Us a Message</h3>
            {renderForm()}
          </div>
        </div>
      </section>
    );
  }

  // Homepage Split Dark CTA + Contact Form
  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="climantra-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden climantra-card-shadow">
          <div className="lg:col-span-5 relative p-8 sm:p-12 flex flex-col justify-center text-white min-h-[320px] bg-[#294145]">
            {cfg.ctaBackgroundImage && (
              <OptimizedImage
                src={cfg.ctaBackgroundImage}
                alt=""
                aria-hidden="true"
                variant="card"
                sizes="(max-width: 1024px) 92vw, 460px"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            )}
            <div className="absolute inset-0 bg-[#294145]/88" />
            <div className="relative z-10">
              <p className="text-xs uppercase tracking-widest text-[#9AD66B] font-semibold mb-3">
                {section.subtitle || 'Help Us Now'}
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-white leading-tight mb-5">
                {cfg.ctaHeading || 'Heaven Is Right Here Hence Let Us Save It Today'}
              </h2>
              <p className="text-sm text-white/80 mb-7">{section.description}</p>
              <ActionButton
                label={cfg.ctaButtonLabel || 'Contact Now'}
                url={cfg.ctaButtonUrl || contact.whatsappUrl || '/contact'}
                isExternal={Boolean(cfg.ctaButtonUrl?.startsWith('http'))}
              />
            </div>
          </div>
          <div className="lg:col-span-7 bg-[#F9F9F9] p-8 sm:p-12">
            <h3 className="font-heading text-3xl text-[#294145] mb-2">
              {section.title || 'Do You Have Any Questions?'}
            </h3>
            <p className="text-sm text-[#666666] mb-6">
              Fill out the form below and our sustainability specialists will get back to you.
            </p>
            {renderForm()}
          </div>
        </div>
      </div>
    </section>
  );
}

export function NewsletterSection({ section }) {
  const cfg = section.config || {};
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setMsg(null);
    try {
      const res = await api.post('/public/newsletter', { email: email.trim(), source_page: 'section' });
      setMsg({ type: 'success', text: res.message });
      setEmail('');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-16" style={{ backgroundColor: cfg.backgroundColor || '#F4F9F0' }}>
      <div className="climantra-container max-w-3xl text-center">
        <SectionHeading
          subtitle={section.subtitle || 'Stay Connected'}
          title={section.title || 'Subscribe to Our Newsletter'}
          description={section.description || 'Receive ESG insights, climate action news, and upcoming professional trainings.'}
        />
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="flex-1 rounded-full border border-gray-200 bg-white px-5 py-3 text-sm focus:outline-none focus:border-[#6EA343]"
          />
          <button type="submit" disabled={loading} className="climantra-btn">
            {loading ? 'Subscribing...' : cfg.buttonLabel || 'Subscribe'}
          </button>
        </form>
        {msg && (
          <p className={`mt-3 text-sm ${msg.type === 'success' ? 'text-[#286E2D]' : 'text-red-600'}`}>
            {msg.text}
          </p>
        )}
      </div>
    </section>
  );
}
