import React, { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import SectionRenderer from '../components/sections/SectionRenderer';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import NotFoundPage from './NotFoundPage';
import initialSnapshot from '../data/initialSnapshot.json';

const INITIAL_HOME = initialSnapshot?.home || null;

function getInitialState(slug, hasPreview) {
  if (slug === 'home' && !hasPreview && INITIAL_HOME?.page) {
    return {
      loading: false,
      notFound: false,
      page: INITIAL_HOME.page,
      sections: INITIAL_HOME.sections || [],
      collections: INITIAL_HOME.collections || null,
      isPreview: false,
    };
  }
  return { loading: true, notFound: false, page: null, sections: [], collections: null, isPreview: false };
}

export default function DynamicCmsPage({ forcedSlug }) {
  const { slug: routeSlug } = useParams();
  const [searchParams] = useSearchParams();
  const slug = forcedSlug || routeSlug || 'home';
  const previewToken = searchParams.get('previewToken');
  const isPreviewFlag = searchParams.get('preview') === '1';
  const hasPreview = Boolean(previewToken || isPreviewFlag);

  const [state, setState] = useState(() => getInitialState(slug, hasPreview));
  const lastHomeFingerprintRef = useRef(
    slug === 'home' && !hasPreview && INITIAL_HOME?.page
      ? JSON.stringify({
          page: INITIAL_HOME.page,
          sections: INITIAL_HOME.sections || [],
          collections: INITIAL_HOME.collections || null,
        })
      : ''
  );

  useEffect(() => {
    let active = true;
    const isInitialHome = slug === 'home' && !hasPreview && Boolean(INITIAL_HOME?.page);

    if (!isInitialHome) {
      setState({ loading: true, notFound: false, page: null, sections: [], collections: null, isPreview: false });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    const qs = new URLSearchParams({ withCollections: '1' });
    if (previewToken) qs.set('previewToken', previewToken);
    else if (isPreviewFlag) qs.set('preview', '1');

    const fetchPage = () => {
      api
        .get(`/public/pages/${encodeURIComponent(slug)}?${qs.toString()}`)
        .then((res) => {
          if (!active) return;
          const nextPayload = {
            page: res.data.page,
            sections: res.data.sections || [],
            collections: res.data.collections || null,
          };
          if (isInitialHome) {
            // Strip raw *_json fields so comparison matches the slimmed snapshot
            const normalized = JSON.stringify({
              page: nextPayload.page,
              sections: nextPayload.sections.map(({ config_json, ...rest }) => rest),
              collections: nextPayload.collections
                ? {
                    ...nextPayload.collections,
                    services: nextPayload.collections.services?.map(({ features_json, ...r }) => r),
                    experts: nextPayload.collections.experts?.map(({ social_links_json, ...r }) => r),
                  }
                : null,
            });
            if (normalized === lastHomeFingerprintRef.current) return;
            lastHomeFingerprintRef.current = normalized;
          }
          setState({
            loading: false,
            notFound: false,
            ...nextPayload,
            isPreview: Boolean(res.data.isPreview),
          });
        })
        .catch(() => {
          if (!active) return;
          if (!isInitialHome) {
            setState({ loading: false, notFound: true, page: null, sections: [], collections: null, isPreview: false });
          }
        });
    };

    // For homepage with instant snapshot, revalidate after idle so LCP image gets 100% network priority
    if (isInitialHome) {
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        const id = window.requestIdleCallback(fetchPage, { timeout: 2500 });
        return () => {
          active = false;
          window.cancelIdleCallback(id);
        };
      }
      const timer = setTimeout(fetchPage, 350);
      return () => {
        active = false;
        clearTimeout(timer);
      };
    }

    fetchPage();
    return () => {
      active = false;
    };
  }, [slug, previewToken, isPreviewFlag, hasPreview]);

  const page = state.page;
  useDocumentMeta({
    title: page?.seo_title || (page ? `${page.title} – Climantra` : 'Climantra'),
    description: page?.seo_description || page?.excerpt || '',
    keywords: page?.seo_keywords || '',
    canonical: page?.canonical_url || (slug === 'home' ? '/' : `/${slug}`),
    ogTitle: page?.og_title || page?.seo_title || page?.title,
    ogDescription: page?.og_description || page?.seo_description || '',
    ogImage: page?.og_image_url || '',
    robots: page?.robots || 'index, follow',
    jsonLd: page
      ? {
          '@context': 'https://schema.org',
          '@type': slug === 'home' ? 'Organization' : 'WebPage',
          name: page.seo_title || page.title,
          description: page.seo_description || page.excerpt,
          url: window.location.href,
        }
      : null,
  });

  if (state.loading) {
    return (
      <div className="climantra-container py-20 space-y-6">
        <div className="h-64 rounded-3xl bg-gray-100 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (state.notFound || !page) {
    return <NotFoundPage />;
  }

  return (
    <div>
      {state.isPreview && (
        <div className="bg-amber-500 text-white text-center py-2 px-4 text-xs font-semibold tracking-wide">
          PREVIEW MODE — Viewing unpublished/draft page "{page.title}" (not visible to public visitors)
        </div>
      )}
      {state.sections.map((section, idx) => (
        <SectionRenderer key={section.id} section={section} collections={state.collections} sectionIndex={idx} />
      ))}
    </div>
  );
}
