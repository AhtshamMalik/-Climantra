import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from '../services/api';
import initialSnapshot from '../data/initialSnapshot.json';

const SiteContext = createContext(null);

const INITIAL_SETTINGS = initialSnapshot?.bootstrap?.settings || null;
const INITIAL_MENUS = initialSnapshot?.bootstrap?.menus || {};

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [menus, setMenus] = useState(INITIAL_MENUS);
  const [loading, setLoading] = useState(!INITIAL_SETTINGS);
  const lastSerializedRef = useRef(JSON.stringify({ settings: INITIAL_SETTINGS, menus: INITIAL_MENUS }));

  const applyDesignTokens = useCallback((s) => {
    if (!s) return;
    const root = document.documentElement;
    const b = s.branding || {};
    const d = s.design || {};
    if (b.primaryColor || d.primaryColor) root.style.setProperty('--climantra-primary', d.primaryColor || b.primaryColor);
    if (b.secondaryColor || d.secondaryColor) root.style.setProperty('--climantra-secondary', d.secondaryColor || b.secondaryColor);
    if (b.accentColor || d.accentColor) root.style.setProperty('--climantra-accent', d.accentColor || b.accentColor);
    if (b.textColor) root.style.setProperty('--climantra-text', b.textColor);
    if (b.headingFont) root.style.setProperty('--climantra-font-heading', `'${b.headingFont}', 'Oswald Fallback', sans-serif`);
    if (b.bodyFont) root.style.setProperty('--climantra-font-body', `'${b.bodyFont}', 'Poppins Fallback', sans-serif`);
    if (d.containerWidth) root.style.setProperty('--climantra-container', d.containerWidth);
    if (d.buttonRadius) root.style.setProperty('--climantra-btn-radius', d.buttonRadius);

    if (b.faviconUrl) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      if (link.getAttribute('href') !== b.faviconUrl) {
        link.href = b.faviconUrl;
      }
    }
  }, []);

  const refreshSite = useCallback(async () => {
    try {
      const res = await api.get('/public/bootstrap');
      const next = { settings: res.data.settings, menus: res.data.menus };
      const serialized = JSON.stringify(next);
      if (serialized !== lastSerializedRef.current) {
        lastSerializedRef.current = serialized;
        setSettings(next.settings);
        setMenus(next.menus);
        applyDesignTokens(next.settings);
      }
    } catch (err) {
      console.error('Failed to bootstrap site settings:', err);
    } finally {
      setLoading(false);
    }
  }, [applyDesignTokens]);

  useEffect(() => {
    // Revalidate live CMS settings in background without blocking initial paint
    const trigger = () => refreshSite();
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = window.requestIdleCallback(trigger, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(trigger, 300);
    return () => clearTimeout(timer);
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
