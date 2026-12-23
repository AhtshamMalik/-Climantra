import React, { useCallback, useEffect, useState } from 'react';
import { Copy, FileText, Link2, RefreshCw, Search, Trash2, Upload, X } from 'lucide-react';
import api from '../../services/api';
import { ConfirmDialog, useToast } from '../components/AdminUI';

export default function MediaLibraryPage() {
  const [items, setItems] = useState([]);
  const [folders, setFolders] = useState([]);
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState('all');
  const [typeFilter, setTypeFilter] = useState('');
  const [uploadFolder, setUploadFolder] = useState('general');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [refs, setRefs] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: '100' });
      if (search) qs.set('search', search);
      if (folder !== 'all') qs.set('folder', folder);
      if (typeFilter) qs.set('type', typeFilter);
      const res = await api.get(`/admin/media?${qs.toString()}`);
      setItems(res.data.items || []);
      setFolders(res.data.folders || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, folder, typeFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetails = async (item) => {
    setSelected({ ...item });
    setRefs(null);
    try {
      const res = await api.get(`/admin/media/${item.id}/references`);
      setRefs(res.data);
    } catch {
      // ignore
    }
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      fd.append('folder', uploadFolder);
      await api.upload('/admin/media/upload', fd);
      toast.success(`Uploaded ${files.length} file(s)`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveMeta = async (e) => {
    e.preventDefault();
    if (!selected) return;
    try {
      const res = await api.put(`/admin/media/${selected.id}`, {
        original_filename: selected.original_filename,
        alt_text: selected.alt_text,
        description: selected.description,
        folder: selected.folder,
      });
      setSelected(res.data);
      toast.success('Media metadata saved');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReplaceFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selected) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.upload(`/admin/media/${selected.id}/replace`, fd);
      setSelected(res.data);
      toast.success('File replaced in-place — all content references updated automatically!');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.del(`/admin/media/${deleteTarget.id}`);
      toast.success('Media file deleted');
      setDeleteTarget(null);
      if (selected?.id === deleteTarget.id) setSelected(null);
      load();
    } catch (err) {
      toast.error(err.message);
      setDeleteTarget(null);
    }
  };

  const copyUrl = (url) => {
    navigator.clipboard?.writeText(`${window.location.origin}${url}`);
    toast.success('Copied image URL to clipboard');
  };

  return (
    <div className="space-y-5">
      {/* Upload & Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-col lg:flex-row gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search media..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm"
            />
          </div>
          <select value={folder} onChange={(e) => setFolder(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
            <option value="all">All Folders</option>
            {folders.map((f) => (
              <option key={f.folder} value={f.folder}>
                {f.folder} ({f.count})
              </option>
            ))}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
            <option value="">All Types</option>
            <option value="image">Images Only</option>
            <option value="document">PDF Documents</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <select value={uploadFolder} onChange={(e) => setUploadFolder(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-xs bg-white">
            <option value="general">Folder: general</option>
            <option value="heroes">Folder: heroes</option>
            <option value="experts">Folder: experts</option>
            <option value="volunteers">Folder: volunteers</option>
            <option value="community">Folder: community</option>
            <option value="branding">Folder: branding</option>
            <option value="documents">Folder: documents</option>
          </select>
          <label className="climantra-btn !py-2 !px-4 !rounded-xl text-xs cursor-pointer">
            <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload Files'}
            <input type="file" multiple accept="image/*,.pdf" onChange={handleUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* Media Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {loading ? (
          <p className="col-span-full text-center py-12 text-sm text-gray-400">Loading media library...</p>
        ) : items.length === 0 ? (
          <p className="col-span-full text-center py-12 text-sm text-gray-400">No media files found.</p>
        ) : (
          items.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => openDetails(m)}
              className="bg-white rounded-2xl border border-gray-200 hover:border-[#6EA343] overflow-hidden text-left shadow-sm transition-all cursor-pointer group"
            >
              <div className="h-32 bg-gray-100 flex items-center justify-center overflow-hidden relative">
                {m.mime_type?.startsWith('image/') ? (
                  <img src={m.url} alt={m.alt_text || m.original_filename} className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                ) : (
                  <div className="text-center p-3">
                    <FileText className="w-8 h-8 text-[#6EA343] mx-auto mb-1" />
                    <span className="text-[10px] font-bold uppercase text-[#294145]">PDF</span>
                  </div>
                )}
                <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px]">
                  #{m.id}
                </span>
              </div>
              <div className="p-2.5">
                <p className="text-xs font-medium text-[#294145] truncate">{m.original_filename}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {m.folder} • {(m.file_size / 1024).toFixed(1)} KB
                </p>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Media Inspector Drawer Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading text-xl text-[#294145]">Media Asset #{selected.id}</h2>
              <button type="button" onClick={() => setSelected(null)} className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="rounded-2xl bg-gray-100 overflow-hidden h-56 flex items-center justify-center">
                  {selected.mime_type?.startsWith('image/') ? (
                    <img src={selected.url} alt={selected.alt_text} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <a href={selected.url} target="_blank" rel="noopener noreferrer" className="climantra-btn text-xs">
                      Open PDF Document
                    </a>
                  )}
                </div>
                <div className="text-xs text-gray-500 space-y-1 bg-[#F9F9F9] p-3 rounded-xl">
                  <p><strong>MIME:</strong> {selected.mime_type}</p>
                  <p><strong>Size:</strong> {(selected.file_size / 1024).toFixed(1)} KB</p>
                  <p className="break-all"><strong>URL:</strong> {selected.url}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => copyUrl(selected.url)} className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                    <Copy className="w-3.5 h-3.5" /> Copy URL
                  </button>
                  <label className="px-3 py-1.5 rounded-xl bg-[#F4F9F0] text-[#294145] hover:bg-[#6EA343] hover:text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                    <RefreshCw className="w-3.5 h-3.5" /> Replace File
                    <input type="file" accept="image/*,.pdf" onChange={handleReplaceFile} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selected)}
                    className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>

                {refs && (
                  <div className="p-3 rounded-xl border border-gray-200 text-xs">
                    <p className="font-semibold text-[#294145] flex items-center gap-1.5 mb-1.5">
                      <Link2 className="w-3.5 h-3.5 text-[#6EA343]" />
                      Content References ({refs.totalRefs})
                    </p>
                    {refs.references?.length === 0 ? (
                      <p className="text-gray-400">Not currently referenced by any content.</p>
                    ) : (
                      <ul className="space-y-1 max-h-28 overflow-y-auto">
                        {refs.references.map((r, i) => (
                          <li key={i} className="text-[11px] text-gray-600">
                            • <strong>{r.module}:</strong> {r.label} {r.published ? '(Published)' : '(Draft)'}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <form onSubmit={handleSaveMeta} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Filename</label>
                  <input
                    value={selected.original_filename || ''}
                    onChange={(e) => setSelected({ ...selected, original_filename: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Alt Text (SEO &amp; Accessibility)</label>
                  <input
                    value={selected.alt_text || ''}
                    onChange={(e) => setSelected({ ...selected, alt_text: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={selected.description || ''}
                    onChange={(e) => setSelected({ ...selected, description: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Folder / Category</label>
                  <input
                    value={selected.folder || 'general'}
                    onChange={(e) => setSelected({ ...selected, folder: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>
                <button type="submit" className="climantra-btn !rounded-xl !py-2.5 text-sm w-full">
                  Save Metadata
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Media File"
        message={`Attempt to delete "${deleteTarget?.original_filename}"? Files currently referenced by published content are protected from accidental deletion.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
