import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import api from '../services/api';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [input, setInput] = useState(initialQ);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useDocumentMeta({
    title: initialQ ? `Search: ${initialQ} – Climantra` : 'Search – Climantra',
    description: 'Search across Climantra sustainability consultancy services, experts, trainings, pages, and articles.',
  });

  useEffect(() => {
    setInput(initialQ);
    if (!initialQ.trim()) {
      setResults(null);
      return;
    }
    setLoading(true);
    api
      .get(`/public/search?q=${encodeURIComponent(initialQ.trim())}`)
      .then((res) => setResults(res.data))
      .catch(() => setResults(null))
      .finally(() => setLoading(false));
  }, [initialQ]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams(input.trim() ? { q: input.trim() } : {});
  };

  const totalMatches = results
    ? (results.pages?.length || 0) +
      (results.services?.length || 0) +
      (results.experts?.length || 0) +
      (results.trainings?.length || 0) +
      (results.blogs?.length || 0)
    : 0;

  return (
    <section className="py-16 md:py-20 bg-[#F9F9F9] min-h-[65vh]">
      <div className="climantra-container max-w-4xl">
        <h1 className="font-heading text-4xl text-[#294145] mb-3">Search Climantra</h1>
        <p className="text-sm text-[#666666] mb-6">
          Find sustainability services, environmental experts, trainings, pages, and research articles.
        </p>

        <form onSubmit={handleSubmit} className="flex gap-3 mb-10">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Try 'ESG', 'GHG', 'HSE', 'Sadia', 'IFRS'..."
              className="w-full pl-12 pr-5 py-3.5 rounded-full bg-white border border-gray-200 text-sm focus:outline-none focus:border-[#6EA343]"
            />
          </div>
          <button type="submit" className="climantra-btn">
            Search
          </button>
        </form>

        {loading && <p className="text-sm text-[#666666]">Searching database...</p>}

        {!loading && results && (
          <div className="space-y-8">
            <p className="text-sm font-medium text-[#294145]">
              Found <span className="text-[#6EA343] font-bold">{totalMatches}</span> result(s) for "{results.query}"
            </p>

            {results.services?.length > 0 && (
              <div className="bg-white rounded-2xl p-6 climantra-card-shadow">
                <h2 className="font-heading text-xl text-[#294145] mb-4">Consultancy Services</h2>
                <div className="divide-y divide-gray-100">
                  {results.services.map((s) => (
                    <Link key={s.id} to="/services" className="block py-3 hover:text-[#6EA343]">
                      <p className="font-semibold text-[#294145]">{s.title}</p>
                      <p className="text-xs text-[#666666] mt-0.5">{s.short_description}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {results.experts?.length > 0 && (
              <div className="bg-white rounded-2xl p-6 climantra-card-shadow">
                <h2 className="font-heading text-xl text-[#294145] mb-4">Experts</h2>
                <div className="divide-y divide-gray-100">
                  {results.experts.map((ex) => (
                    <Link key={ex.id} to="/experts" className="block py-3 hover:text-[#6EA343]">
                      <p className="font-semibold text-[#294145]">{ex.full_name}</p>
                      <p className="text-xs text-[#6EA343]">{ex.designation} {ex.location ? `• ${ex.location}` : ''}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {results.trainings?.length > 0 && (
              <div className="bg-white rounded-2xl p-6 climantra-card-shadow">
                <h2 className="font-heading text-xl text-[#294145] mb-4">Trainings & Events</h2>
                <div className="divide-y divide-gray-100">
                  {results.trainings.map((t) => (
                    <Link key={t.id} to="/trainings" className="block py-3 hover:text-[#6EA343]">
                      <p className="font-semibold text-[#294145]">{t.title}</p>
                      <p className="text-xs text-[#666666]">{t.schedule_text} • {t.location}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {results.blogs?.length > 0 && (
              <div className="bg-white rounded-2xl p-6 climantra-card-shadow">
                <h2 className="font-heading text-xl text-[#294145] mb-4">Blog Articles</h2>
                <div className="divide-y divide-gray-100">
                  {results.blogs.map((b) => (
                    <Link key={b.id} to={`/blog/${b.slug}`} className="block py-3 hover:text-[#6EA343]">
                      <p className="font-semibold text-[#294145]">{b.title}</p>
                      <p className="text-xs text-[#666666] line-clamp-2">{b.excerpt}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {results.pages?.length > 0 && (
              <div className="bg-white rounded-2xl p-6 climantra-card-shadow">
                <h2 className="font-heading text-xl text-[#294145] mb-4">Pages</h2>
                <div className="divide-y divide-gray-100">
                  {results.pages.map((p) => (
                    <Link key={p.id} to={p.slug === 'home' ? '/' : `/${p.slug}`} className="block py-3 hover:text-[#6EA343]">
                      <p className="font-semibold text-[#294145]">{p.title}</p>
                      <p className="text-xs text-[#666666]">{p.seo_description || p.excerpt}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
