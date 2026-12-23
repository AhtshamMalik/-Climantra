import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Edit3, Eye, Globe, Layers, Plus, Search, Trash2, X } from 'lucide-react';
import api from '../../services/api';
import { ConfirmDialog, MediaField, useToast } from '../components/AdminUI';

const EMPTY_PAGE = {
  title: '',
  slug: '',
  status: 'draft',
  excerpt: '',
  seo_title: '',
  seo_description: '',
  seo_keywords: '',
  canonical_url: '',
  og_title: '',
  og_description: '',
  og_image_media_id: null,
  og_image_url: '',
  robots: 'index, follow',
};

export default function PagesManager() {
  const [pages, setPages] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_PAGE);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (statusFilter) qs.set('status', statusFilter);
      const res = await api.get(`/admin/pages?${qs.toString()}`);
      setPages(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_PAGE);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    setForm({
      title: p.title || '',
      slug: p.slug || '',
      status: p.status || 'draft',
      excerpt: p.excerpt || '',
      seo_title: p.seo_title || '',
      seo_description: p.seo_description || '',
      seo_keywords: p.seo_keywords || '',
      canonical_url: p.canonical_url || '',
      og_title: p.og_title || '',
      og_description: p.og_description || '',
      og_image_media_id: p.og_image_media_id || null,
      og_image_url: p.og_image_url || '',
      robots: p.robots || 'index, follow',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      delete payload.og_image_url;
      if (editingId) {
        await api.put(`/admin/pages/${editingId}`, payload);
        toast.success('Page updated');
      } else {
        await api.post('/admin/pages', payload);
        toast.success('Page created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (p) => {
    const next = p.status === 'published' ? 'draft' : 'published';
    try {
      await api.patch(`/admin/pages/${p.id}/status`, { status: next });
      toast.success(`Page "${p.title}" is now ${next}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDuplicate = async (p) => {
    try {
      await api.post(`/admin/pages/${p.id}/duplicate`);
      toast.success(`Duplicated "${p.title}"`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openPreview = async (p) => {
    try {
      const res = await api.post(`/admin/pages/${p.id}/preview-token`);
      window.open(res.data.previewUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.del(`/admin/pages/${deleteTarget.id}`);
      toast.success('Page deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pages by title or slug..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#6EA343]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <button type="button" onClick={openCreate} className="climantra-btn !py-2.5 !px-4 !rounded-xl text-sm">
          <Plus className="w-4 h-4" /> New Page
        </button>
      </div>

      {/* Responsive Table / Cards */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F9F9F9] border-b border-gray-100 text-xs uppercase text-gray-500">
              <tr>
                <th className="py-3.5 px-4">Page</th>
                <th className="py-3.5 px-4 hidden md:table-cell">URL Slug</th>
                <th className="py-3.5 px-4 hidden sm:table-cell">Sections</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={5} className="py-10 text-center text-gray-400">Loading pages...</td></tr>
              ) : pages.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-gray-400">No pages found.</td></tr>
              ) : (
                pages.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F4F9F0]/40">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#294145]">
                        {p.title}{' '}
                        {p.is_homepage ? (
                          <span className="ml-1 px-2 py-0.5 rounded-full bg-[#294145] text-white text-[10px]">Home</span>
                        ) : null}
                      </p>
                      <p className="text-xs text-gray-400 md:hidden">/{p.slug}</p>
                    </td>
                    <td className="py-3.5 px-4 hidden md:table-cell font-mono text-xs text-gray-600">
                      {p.is_homepage ? '/' : `/${p.slug}`}
                    </td>
                    <td className="py-3.5 px-4 hidden sm:table-cell text-xs text-gray-600">
                      {p.sections_count || 0} blocks
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => toggleStatus(p)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
                          p.status === 'published'
                            ? 'bg-green-100 text-green-800 hover:bg-green-200'
                            : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        }`}
                      >
                        {p.status}
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        <Link
                          to={`/admin/page-builder?pageId=${p.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#6EA343] text-white text-xs font-medium hover:bg-[#294145]"
                          title="Open in Visual Page Builder"
                        >
                          <Layers className="w-3.5 h-3.5" /> Builder
                        </Link>
                        <button
                          type="button"
                          onClick={() => openPreview(p)}
                          className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-[#294145] cursor-pointer"
                          title="Live Preview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-[#294145] cursor-pointer"
                          title="Edit Page & SEO"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(p)}
                          className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-[#294145] cursor-pointer"
                          title="Duplicate Page"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        {!p.is_homepage && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                            title="Delete Page"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Page Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-heading text-2xl text-[#294145]">{editingId ? 'Edit Page & SEO' : 'Create New Page'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Page Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">URL Slug</label>
                  <input
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="auto-generated-from-title"
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm bg-white"
                  >
                    <option value="draft">Draft (Private)</option>
                    <option value="published">Published (Public)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Robots Directive</label>
                  <select
                    value={form.robots}
                    onChange={(e) => setForm({ ...form, robots: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm bg-white"
                  >
                    <option value="index, follow">index, follow</option>
                    <option value="noindex, follow">noindex, follow</option>
                    <option value="noindex, nofollow">noindex, nofollow</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Page Excerpt</label>
                <textarea
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="pt-3 border-t border-gray-100">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6EA343] mb-3 flex items-center gap-1.5">
                  <Globe className="w-4 h-4" /> SEO &amp; Open Graph Metadata
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">SEO Title</label>
                    <input
                      value={form.seo_title}
                      onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Meta Description</label>
                    <textarea
                      rows={2}
                      value={form.seo_description}
                      onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Keywords</label>
                      <input
                        value={form.seo_keywords}
                        onChange={(e) => setForm({ ...form, seo_keywords: e.target.value })}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Canonical URL</label>
                      <input
                        value={form.canonical_url}
                        onChange={(e) => setForm({ ...form, canonical_url: e.target.value })}
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <MediaField
                    label="Open Graph Share Image"
                    valueUrl={form.og_image_url}
                    onPick={(m) => setForm({ ...form, og_image_media_id: m.id, og_image_url: m.url })}
                    onClear={() => setForm({ ...form, og_image_media_id: null, og_image_url: '' })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-gray-200 text-sm cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="climantra-btn !rounded-xl !py-2 text-sm">
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Page'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Page"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? Its sections will no longer be visible publicly.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
