import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { ArrowLeft, Calendar, Eye, Tag, User } from 'lucide-react';
import api from '../services/api';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import OptimizedImage from '../utils/imageHelper';
import NotFoundPage from './NotFoundPage';

export default function BlogDetailPage({ forcedSlug }) {
  const { slug: routeSlug } = useParams();
  const [searchParams] = useSearchParams();
  const slug = forcedSlug || routeSlug;
  const preview = searchParams.get('preview') === '1';

  const [state, setState] = useState({ loading: true, notFound: false, post: null, related: [] });

  useEffect(() => {
    let active = true;
    setState((s) => ({ ...s, loading: true, notFound: false }));
    api
      .get(`/public/blogs/${encodeURIComponent(slug)}${preview ? '?preview=1' : ''}`)
      .then((res) => {
        if (!active) return;
        setState({ loading: false, notFound: false, post: res.data.post, related: res.data.related || [] });
      })
      .catch(() => {
        if (!active) return;
        setState({ loading: false, notFound: true, post: null, related: [] });
      });
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => {
      active = false;
    };
  }, [slug, preview]);

  const post = state.post;
  useDocumentMeta({
    title: post?.meta_title || (post ? `${post.title} | Climantra` : 'Blog – Climantra'),
    description: post?.meta_description || post?.excerpt || '',
    keywords: post?.meta_keywords || '',
    canonical: post?.canonical_url || (post ? `/blog/${post.slug}` : ''),
    ogTitle: post?.og_title || post?.title,
    ogDescription: post?.og_description || post?.excerpt,
    ogImage: post?.og_image_url || post?.featured_image_url || '',
    robots: post?.robots || 'index, follow',
    jsonLd: post
      ? {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: post.title,
          author: { '@type': 'Organization', name: post.author_name || 'Climantra' },
          datePublished: post.publish_date,
          description: post.excerpt,
        }
      : null,
  });

  if (state.loading) {
    return (
      <div className="climantra-container max-w-4xl py-16 space-y-6">
        <div className="h-10 w-2/3 bg-gray-100 rounded-xl animate-pulse" />
        <div className="h-72 bg-gray-100 rounded-2xl animate-pulse" />
        <div className="h-40 bg-gray-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (state.notFound || !post) return <NotFoundPage />;

  const cleanHtml = DOMPurify.sanitize(post.content_html || '');

  return (
    <article className="bg-white">
      {/* Banner */}
      <div className="relative bg-[#294145] text-white py-16 md:py-20 overflow-hidden">
        {post.featured_image_url && (
          <OptimizedImage
            src={post.featured_image_url}
            alt=""
            aria-hidden="true"
            variant="hero"
            sizes="100vw"
            loading="eager"
            fetchPriority="high"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-25"
          />
        )}
        <div className="relative z-10 climantra-container max-w-4xl">
          <Link to="/blog" className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[#A4D879] hover:text-white mb-5">
            <ArrowLeft className="w-4 h-4" /> Back to Blog
          </Link>
          {post.category_name && (
            <span className="inline-block ml-4 px-3 py-1 rounded-full bg-[#6EA343] text-white text-xs font-medium">
              {post.category_name}
            </span>
          )}
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-semibold text-white leading-tight mt-2">
            {post.title}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-5 text-xs sm:text-sm text-white/80">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#6EA343]" />
              {post.author_name}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#6EA343]" />
              {post.publish_date
                ? new Date(post.publish_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                : 'Published'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-[#6EA343]" />
              {post.views_count || 0} views
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="climantra-container max-w-4xl py-12 md:py-16">
        {post.featured_image_url && (
          <div className="rounded-3xl overflow-hidden climantra-card-shadow mb-10">
            <OptimizedImage
              src={post.featured_image_url}
              alt={post.featured_image_alt || post.title}
              variant="full"
              sizes="(max-width: 896px) 94vw, 850px"
              loading="eager"
              className="w-full max-h-[460px] object-cover"
            />
          </div>
        )}

        <div className="climantra-prose" dangerouslySetInnerHTML={{ __html: cleanHtml }} />

        {Array.isArray(post.tags) && post.tags.length > 0 && (
          <div className="mt-10 pt-6 border-t border-gray-100 flex flex-wrap items-center gap-2">
            <Tag className="w-4 h-4 text-[#6EA343] mr-1" />
            {post.tags.map((tg) => (
              <Link
                key={tg.id}
                to={`/blog`}
                className="px-3.5 py-1 rounded-full bg-[#F4F9F0] text-[#294145] text-xs font-medium hover:bg-[#6EA343] hover:text-white transition-colors"
              >
                #{tg.name}
              </Link>
            ))}
          </div>
        )}

        {state.related?.length > 0 && (
          <div className="mt-14 pt-10 border-t border-gray-100">
            <h2 className="font-heading text-2xl text-[#294145] mb-6">Related Articles</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {state.related.map((r) => (
                <Link key={r.id} to={`/blog/${r.slug}`} className="bg-white rounded-2xl overflow-hidden climantra-card-shadow hover:-translate-y-1 transition-transform">
                  {r.featured_image_url && (
                    <OptimizedImage
                      src={r.featured_image_url}
                      alt={r.title}
                      variant="card"
                      sizes="(max-width: 640px) 92vw, 280px"
                      className="w-full h-36 object-cover"
                    />
                  )}
                  <div className="p-4">
                    <h3 className="font-heading text-lg text-[#294145] line-clamp-2">{r.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
