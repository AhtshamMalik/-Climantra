import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Search } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function NotFoundPage() {
  useDocumentMeta({
    title: 'Page Not Found (404) – Climantra',
    description: 'The requested page could not be found on Climantra.',
    robots: 'noindex, follow',
  });

  return (
    <section className="min-h-[65vh] flex items-center justify-center py-20 bg-[#F4F9F0]">
      <div className="climantra-container max-w-xl text-center">
        <p className="font-heading text-8xl font-bold text-[#6EA343] leading-none">404</p>
        <h1 className="font-heading text-3xl sm:text-4xl text-[#294145] mt-4 mb-3">Page Not Found</h1>
        <p className="text-sm sm:text-base text-[#666666] mb-8">
          The page you are looking for may have been moved, unpublished, or does not exist.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link to="/" className="climantra-btn">
            <Home className="w-4 h-4" /> Back to Homepage
          </Link>
          <Link to="/search" className="climantra-btn-outline">
            <Search className="w-4 h-4" /> Search Website
          </Link>
        </div>
      </div>
    </section>
  );
}
