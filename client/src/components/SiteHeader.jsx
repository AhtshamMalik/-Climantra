import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Search, ChevronDown, Facebook, Instagram, Linkedin, Youtube, MessageCircle } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import OptimizedImage from '../utils/imageHelper';

function SocialLinks({ social = {}, className = '' }) {
  const links = [
    { key: 'facebook', url: social.facebook, icon: Facebook, label: 'Facebook' },
    { key: 'instagram', url: social.instagram, icon: Instagram, label: 'Instagram' },
    { key: 'linkedin', url: social.linkedin, icon: Linkedin, label: 'LinkedIn' },
    { key: 'whatsapp', url: social.whatsapp, icon: MessageCircle, label: 'WhatsApp' },
    { key: 'youtube', url: social.youtube, icon: Youtube, label: 'YouTube' },
  ].filter((l) => l.url);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {links.map((item) => {
        const Icon = item.icon;
        return (
          <a
            key={item.key}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            className="w-8 h-8 rounded-full bg-[#F4F9F0] text-[#294145] hover:bg-[#6EA343] hover:text-white flex items-center justify-center transition-colors"
          >
            <Icon className="w-4 h-4" />
          </a>
        );
      })}
    </div>
  );
}

export default function SiteHeader() {
  const { settings, menus } = useSite();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const branding = settings?.branding || {};
  const header = settings?.header || {};
  const contact = settings?.contact || {};
  const navItems = menus?.header?.items || menus?.['header-primary']?.items || [];

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
  };

  return (
    <header
      className={`w-full z-40 border-b border-gray-100 transition-shadow ${
        header.sticky !== false ? 'sticky top-0 shadow-sm' : 'relative'
      }`}
      style={{ backgroundColor: header.backgroundColor || '#FFFFFF' }}
    >
      <div className="climantra-container">
        <div className="flex items-center justify-between min-h-[82px] lg:min-h-[96px] gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label={branding.siteName || 'Climantra'}>
            {branding.primaryLogoUrl ? (
              <OptimizedImage
                src={branding.primaryLogoUrl}
                alt={branding.siteName || 'Climantra'}
                variant="logo"
                width={64}
                height={64}
                loading="eager"
                decoding="sync"
                className="h-14 lg:h-16 w-14 lg:w-16 object-contain"
              />
            ) : (
              <span className="font-heading text-2xl font-bold text-[#294145]">
                {branding.siteName || 'Climantra'}
              </span>
            )}
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-6" aria-label="Main Navigation">
            {navItems.map((item) => (
              <div key={item.id} className="relative group">
                {item.is_external ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13.5px] font-medium uppercase tracking-wide transition-colors hover:text-[#6EA343] py-2 inline-flex items-center gap-1"
                    style={{ color: header.textColor || '#0E0E0E' }}
                  >
                    {item.label}
                  </a>
                ) : (
                  <NavLink
                    to={item.url}
                    end={item.url === '/'}
                    className={({ isActive }) =>
                      `text-[13.5px] font-medium uppercase tracking-wide transition-colors py-2 inline-flex items-center gap-1 ${
                        isActive ? 'text-[#6EA343] font-semibold' : 'hover:text-[#6EA343]'
                      }`
                    }
                    style={({ isActive }) => ({
                      color: isActive ? header.activeColor || '#6EA343' : header.textColor || '#0E0E0E',
                    })}
                  >
                    {item.label}
                    {item.children?.length > 0 && <ChevronDown className="w-3.5 h-3.5" />}
                  </NavLink>
                )}

                {item.children?.length > 0 && (
                  <div className="absolute left-0 top-full pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all min-w-[200px] z-50">
                    <div className="bg-white rounded-xl climantra-card-shadow border border-gray-100 py-2">
                      {item.children.map((child) =>
                        child.is_external ? (
                          <a
                            key={child.id}
                            href={child.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block px-4 py-2 text-sm text-[#294145] hover:bg-[#F4F9F0] hover:text-[#6EA343]"
                          >
                            {child.label}
                          </a>
                        ) : (
                          <Link
                            key={child.id}
                            to={child.url}
                            className="block px-4 py-2 text-sm text-[#294145] hover:bg-[#F4F9F0] hover:text-[#6EA343]"
                          >
                            {child.label}
                          </Link>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Right Socials + Search + Mobile Menu Button */}
          <div className="flex items-center gap-2.5">
            {header.showSocialIcons !== false && (
              <SocialLinks social={contact.social} className="hidden xl:flex" />
            )}

            {header.showSearch !== false && (
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Toggle Search"
                className="w-9 h-9 rounded-full bg-[#F4F9F0] text-[#294145] hover:bg-[#6EA343] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            {header.showCta && header.ctaLabel && (
              <Link to={header.ctaUrl || '/contact'} className="hidden md:inline-flex climantra-btn !py-2 !px-4 text-sm">
                {header.ctaLabel}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="lg:hidden w-10 h-10 rounded-xl bg-[#F4F9F0] text-[#294145] hover:bg-[#6EA343] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Inline Search Bar */}
        {searchOpen && (
          <form onSubmit={handleSearch} className="pb-4 pt-1 flex gap-2">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search services, experts, trainings, articles..."
              className="flex-1 rounded-full border border-gray-200 px-5 py-2.5 text-sm focus:outline-none focus:border-[#6EA343]"
              autoFocus
            />
            <button type="submit" className="climantra-btn !py-2 !px-5 text-sm">
              Search
            </button>
          </form>
        )}
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-gray-100 shadow-lg">
          <div className="climantra-container py-4 space-y-1">
            {navItems.map((item) =>
              item.is_external ? (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="block py-2.5 px-3 rounded-lg text-sm font-medium uppercase text-[#294145] hover:bg-[#F4F9F0] hover:text-[#6EA343]"
                >
                  {item.label}
                </a>
              ) : (
                <NavLink
                  key={item.id}
                  to={item.url}
                  end={item.url === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block py-2.5 px-3 rounded-lg text-sm font-medium uppercase ${
                      isActive ? 'bg-[#F4F9F0] text-[#6EA343] font-semibold' : 'text-[#294145] hover:bg-[#F4F9F0]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
            <div className="pt-3 border-t border-gray-100 mt-3 flex items-center justify-between flex-wrap gap-3">
              <SocialLinks social={contact.social} />
              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="climantra-btn !py-2 !px-4 text-xs"
              >
                Get in Touch
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
