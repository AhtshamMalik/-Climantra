import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import SectionRenderer from '../components/sections/SectionRenderer';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import NotFoundPage from './NotFoundPage';

export default function DynamicCmsPage({ forcedSlug }) {
  const { slug: routeSlug } = useParams();
  const [searchParams] = useSearchParams();
  const slug = forcedSlug || routeSlug || 'home';
  const previewToken = searchParams.get('previewToken');
  const isPreviewFlag = searchParams.get('preview') === '1';

  const [state, setState] = useState({ loading: true, notFound: false, page: null, sections: [], isPreview: false });

  useEffect(() => {
    let active = true;
    setState((s) => ({ ...s, loading: true, notFound: false }));
    const qs = new URLSearchParams();
    if (previewToken) qs.set('previewToken', previewToken);
    else if (isPreviewFlag) qs.set('preview', '1');

    api
      .get(`/public/pages/${encodeURIComponent(slug)}${qs.toString() ? `?${qs.toString()}` : ''}`)
      .then((res) => {
        if (!active) return;
        setState({
          loading: false,
          notFound: false,
          page: res.data.page,
          sections: res.data.sections || [],
          isPreview: Boolean(res.data.isPreview),
        });
      })
      .catch(() => {
        if (!active) return;
        setState({ loading: false, notFound: true, page: null, sections: [], isPreview: false });
      });

    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => {
      active = false;
    };
  }, [slug, previewToken, isPreviewFlag]);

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
      {state.sections.map((section) => (
        <SectionRenderer key={section.id} section={section} />
      ))}
    </div>
  );
}
