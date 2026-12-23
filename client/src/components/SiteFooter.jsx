import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Facebook, Instagram, Linkedin, Youtube, MessageCircle, CheckCircle2, Send } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import api from '../services/api';
import OptimizedImage from '../utils/imageHelper';

export default function SiteFooter() {
  const { settings, menus } = useSite();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const footer = settings?.footer || {};
  const contact = settings?.contact || {};
  const social = contact.social || {};
  const quickLinks = menus?.footer?.items || menus?.['footer-quick-links']?.items || [];
  const whyItems = Array.isArray(footer.whyChooseItems) ? footer.whyChooseItems : [];

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await api.post('/public/newsletter', { email: email.trim(), source_page: 'footer' });
      setFeedback({ type: 'success', text: res.message || 'Subscribed successfully!' });
      setEmail('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Subscription failed. Please check your email.' });
    } finally {
      setSubmitting(false);
    }
  };

  const socialItems = [
    { key: 'facebook', url: social.facebook, icon: Facebook, label: 'Facebook' },
    { key: 'instagram', url: social.instagram, icon: Instagram, label: 'Instagram' },
    { key: 'linkedin', url: social.linkedin, icon: Linkedin, label: 'LinkedIn' },
    { key: 'whatsapp', url: social.whatsapp, icon: MessageCircle, label: 'WhatsApp' },
    { key: 'youtube', url: social.youtube, icon: Youtube, label: 'YouTube' },
  ].filter((s) => s.url);

  return (
    <footer
      className="relative text-white overflow-hidden cv-auto"
      style={{ backgroundColor: footer.backgroundColor || '#294145' }}
    >
      {footer.backgroundImageUrl && (
        <OptimizedImage
          src={footer.backgroundImageUrl}
          alt=""
          aria-hidden="true"
          variant="full"
          sizes="100vw"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-15 pointer-events-none"
        />
      )}

      <div className="relative z-10 climantra-container pt-14 pb-8">
        {/* Top Brand + Tagline Strip */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-white/20">
          <Link to="/" className="shrink-0">
            <OptimizedImage
              src={footer.logoUrl || '/uploads/original/climantra-removebg-preview.png'}
              alt="Climantra"
              variant="logo"
              width={80}
              height={80}
              loading="lazy"
              decoding="async"
              className="h-20 w-20 object-contain bg-white/95 rounded-xl p-2"
            />
          </Link>
          <p className="text-center md:text-right text-base md:text-lg font-medium text-white/95 max-w-2xl">
            {footer.tagline || 'Empowering Sustainable Development Through Knowledge, Innovation, and Action.'}
          </p>
        </div>

        {/* 4-Column Main Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 py-12">
          {/* Column 1: Description, Socials, Contact */}
          <div className="space-y-4">
            <p className="text-sm text-white/80 leading-relaxed">
              {footer.description}
            </p>
            <div className="flex items-center gap-2 pt-1">
              {socialItems.map((s) => {
                const Icon = s.icon;
                return (
                  <a
                    key={s.key}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="w-9 h-9 rounded-full bg-white/15 hover:bg-[#6EA343] text-white flex items-center justify-center transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
            </div>
            <ul className="space-y-2.5 pt-2 text-sm text-white/85">
              {contact.address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#6EA343] shrink-0 mt-0.5" />
                  <span>{contact.address}</span>
                </li>
              )}
              {contact.phone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#6EA343] shrink-0" />
                  <a href={contact.whatsappUrl || `tel:${contact.phone}`} target="_blank" rel="noopener noreferrer" className="hover:text-[#6EA343]">
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#6EA343] shrink-0" />
                  <a href={`mailto:${contact.email}`} className="hover:text-[#6EA343]">
                    {contact.email}
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h4 className="font-heading text-xl text-white mb-5 tracking-wide">Quick Links</h4>
            <ul className="space-y-2.5 text-sm">
              {quickLinks.map((item) => (
                <li key={item.id}>
                  {item.is_external ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white/80 hover:text-[#6EA343] transition-colors inline-flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6EA343]" />
                      {item.label}
                    </a>
                  ) : (
                    <Link
                      to={item.url}
                      className="text-white/80 hover:text-[#6EA343] transition-colors inline-flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6EA343]" />
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Why Choose Climantra */}
          <div>
            <h4 className="font-heading text-xl text-white mb-5 tracking-wide">
              {footer.whyChooseTitle || 'Why Choose Climantra'}
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              {whyItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#6EA343] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Newsletter */}
          <div>
            <h4 className="font-heading text-xl text-white mb-4 tracking-wide">
              {footer.newsletterTitle || 'Get Interesting News'}
            </h4>
            <p className="text-sm text-white/75 mb-4">
              {footer.newsletterSubtitle || 'Stay updated with sustainability insights, climate action news, and upcoming trainings.'}
            </p>
            <form onSubmit={handleSubscribe} className="space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full rounded-full bg-white text-[#294145] px-4 py-3 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6EA343]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full climantra-btn !bg-[#6EA343] hover:!bg-[#5b8b35] disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Subscribing...' : 'Subscribe'}
              </button>
              {feedback && (
                <p
                  className={`text-xs px-3 py-2 rounded-lg ${
                    feedback.type === 'success' ? 'bg-green-900/60 text-green-200' : 'bg-red-900/60 text-red-200'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Copyright Bottom Bar */}
        <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
          <p>{footer.copyrightText || '© 2024–2026 Climantra. All rights reserved.'}</p>
          <div className="flex items-center gap-4">
            <Link to="/official-documents-downloads" className="hover:text-[#6EA343]">
              Official Downloads
            </Link>
            <Link to="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-[#6EA343]">
              Sitemap
            </Link>
            <Link to="/admin/login" className="hover:text-[#6EA343]">
              Admin CMS
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
