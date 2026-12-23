import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [menus, setMenus] = useState({});
  const [loading, setLoading] = useState(true);

  const applyDesignTokens = useCallback((s) => {
    if (!s) return;
    const root = document.documentElement;
    const b = s.branding || {};
    const d = s.design || {};
    if (b.primaryColor || d.primaryColor) root.style.setProperty('--climantra-primary', d.primaryColor || b.primaryColor);
    if (b.secondaryColor || d.secondaryColor) root.style.setProperty('--climantra-secondary', d.secondaryColor || b.secondaryColor);
    if (b.accentColor || d.accentColor) root.style.setProperty('--climantra-accent', d.accentColor || b.accentColor);
    if (b.textColor) root.style.setProperty('--climantra-text', b.textColor);
    if (b.headingFont) root.style.setProperty('--climantra-font-heading', `'${b.headingFont}', sans-serif`);
    if (b.bodyFont) root.style.setProperty('--climantra-font-body', `'${b.bodyFont}', sans-serif`);
    if (d.containerWidth) root.style.setProperty('--climantra-container', d.containerWidth);
    if (d.buttonRadius) root.style.setProperty('--climantra-btn-radius', d.buttonRadius);

    if (b.faviconUrl) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = b.faviconUrl;
    }
  }, []);

  const refreshSite = useCallback(async () => {
    try {
      const res = await api.get('/public/bootstrap');
      setSettings(res.data.settings);
      setMenus(res.data.menus);
      applyDesignTokens(res.data.settings);
    } catch (err) {
      console.error('Failed to bootstrap site settings:', err);
    } finally {
      setLoading(false);
    }
  }, [applyDesignTokens]);

  useEffect(() => {
    refreshSite();
  }, [refreshSite]);

  return (
    <SiteContext.Provider value={{ settings, menus, loading, refreshSite }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
