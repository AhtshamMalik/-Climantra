import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, X, Upload, Search, Image as ImageIcon, Bold, Italic, Underline, List, ListOrdered, Heading2, Link as LinkIcon, Quote, Code } from 'lucide-react';
import api from '../../services/api';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  return (
    <ToastContext.Provider value={{ success: (m) => push(m, 'success'), error: (m) => push(m, 'error') }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[90] space-y-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-xl shadow-lg border text-sm ${
              t.type === 'success'
                ? 'bg-[#294145] text-white border-[#6EA343]'
                : 'bg-red-600 text-white border-red-400'
            }`}
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-[#9AD66B] shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-white shrink-0 mt-0.5" />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4" onClick={onCancel}>
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-heading text-xl text-[#294145] mb-2">{title}</h3>
        <p className="text-sm text-[#666666] mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function MediaPickerModal({ open, onClose, onSelect, onlyImages = true }) {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState('all');
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        limit: '60',
        ...(search ? { search } : {}),
        ...(folder !== 'all' ? { folder } : {}),
        ...(onlyImages ? { type: 'image' } : {}),
      });
      const res = await api.get(`/admin/media?${qs.toString()}`);
      setItems(res.data.items || []);
      setFolders(res.data.folders || []);
    } catch (err) {
      toast?.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, folder, onlyImages, toast]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      fd.append('folder', folder === 'all' ? 'general' : folder);
      await api.upload('/admin/media/upload', fd);
      toast?.success(`Uploaded ${files.length} file(s)`);
      load();
    } catch (err) {
      toast?.error(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-xl text-[#294145]">Select Media Asset</h3>
            <p className="text-xs text-[#666666]">Choose from your SQLite Media Library or upload a new file.</p>
          </div>
          <div className="flex items-center gap-2">
            <label className="climantra-btn !py-2 !px-4 text-xs cursor-pointer">
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Upload'}
              <input type="file" multiple accept="image/*,.pdf" onChange={handleUpload} className="hidden" />
            </label>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-gray-100 flex flex-wrap gap-3 items-center bg-[#F9F9F9]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search filename or alt text..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:border-[#6EA343]"
            />
          </div>
          <select
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
          >
            <option value="all">All Folders</option>
            {folders.map((f) => (
              <option key={f.folder} value={f.folder}>
                {f.folder} ({f.count})
              </option>
            ))}
          </select>
        </div>

        <div className="p-4 overflow-y-auto flex-1">
          {loading ? (
            <p className="text-sm text-center py-10 text-gray-500">Loading media...</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-center py-10 text-gray-500">No media files found.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {items.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSelect(m);
                    onClose();
                  }}
                  className="group border border-gray-200 hover:border-[#6EA343] rounded-xl overflow-hidden text-left bg-white transition-all cursor-pointer"
                >
                  <div className="h-28 bg-gray-100 flex items-center justify-center overflow-hidden">
                    {m.mime_type?.startsWith('image/') ? (
                      <img src={m.url} alt={m.alt_text || m.original_filename} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="text-xs font-semibold text-[#294145] p-2 text-center">PDF Document</div>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="text-[11px] font-medium text-[#294145] truncate">{m.original_filename}</p>
                    <p className="text-[10px] text-gray-400">ID #{m.id}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MediaField({ label, valueUrl, onPick, onClear, onlyImages = true }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      {label && <label className="block text-xs font-semibold text-[#294145] mb-1.5">{label}</label>}
      <div className="flex items-center gap-3 p-2.5 rounded-xl border border-gray-200 bg-white">
        <div className="w-14 h-14 rounded-lg bg-gray-100 overflow-hidden flex items-center justify-center shrink-0">
          {valueUrl ? (
            valueUrl.endsWith('.pdf') ? (
              <span className="text-[10px] font-bold text-[#294145]">PDF</span>
            ) : (
              <img src={valueUrl} alt="" className="w-full h-full object-cover" />
            )
          ) : (
            <ImageIcon className="w-5 h-5 text-gray-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-600 truncate">{valueUrl || 'No media selected'}</p>
          <div className="flex gap-2 mt-1.5">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-[#F4F9F0] text-[#294145] hover:bg-[#6EA343] hover:text-white text-xs font-medium cursor-pointer"
            >
              Choose Media
            </button>
            {valueUrl && onClear && (
              <button
                type="button"
                onClick={onClear}
                className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-xs font-medium cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
      <MediaPickerModal open={open} onClose={() => setOpen(false)} onSelect={onPick} onlyImages={onlyImages} />
    </div>
  );
}

export function RichTextEditor({ value = '', onChange }) {
  const editorRef = useRef(null);
  const [htmlMode, setHtmlMode] = useState(false);

  useEffect(() => {
    if (!htmlMode && editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value, htmlMode]);

  const exec = (cmd, arg = null) => {
    document.execCommand(cmd, false, arg);
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  const addLink = () => {
    const url = window.prompt('Enter URL (https://...)');
    if (url) exec('createLink', url);
  };

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
      <div className="flex flex-wrap items-center gap-1 p-2 bg-[#F9F9F9] border-b border-gray-200">
        {!htmlMode && (
          <>
            <button type="button" onClick={() => exec('bold')} title="Bold" className="p-1.5 rounded hover:bg-gray-200 cursor-pointer"><Bold className="w-4 h-4" /></button>
            <button type="button" onClick={() => exec('italic')} title="Italic" className="p-1.5 rounded hover:bg-gray-200 cursor-pointer"><Italic className="w-4 h-4" /></button>
            <button type="button" onClick={() => exec('underline')} title="Underline" className="p-1.5 rounded hover:bg-gray-200 cursor-pointer"><Underline className="w-4 h-4" /></button>
            <button type="button" onClick={() => exec('formatBlock', 'h2')} title="Heading 2" className="p-1.5 rounded hover:bg-gray-200 cursor-pointer"><Heading2 className="w-4 h-4" /></button>
            <button type="button" onClick={() => exec('insertUnorderedList')} title="Bullet List" className="p-1.5 rounded hover:bg-gray-200 cursor-pointer"><List className="w-4 h-4" /></button>
            <button type="button" onClick={() => exec('insertOrderedList')} title="Numbered List" className="p-1.5 rounded hover:bg-gray-200 cursor-pointer"><ListOrdered className="w-4 h-4" /></button>
            <button type="button" onClick={() => exec('formatBlock', 'blockquote')} title="Quote" className="p-1.5 rounded hover:bg-gray-200 cursor-pointer"><Quote className="w-4 h-4" /></button>
            <button type="button" onClick={addLink} title="Insert Link" className="p-1.5 rounded hover:bg-gray-200 cursor-pointer"><LinkIcon className="w-4 h-4" /></button>
          </>
        )}
        <button
          type="button"
          onClick={() => setHtmlMode((v) => !v)}
          className={`ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
            htmlMode ? 'bg-[#294145] text-white' : 'bg-white border border-gray-200 text-gray-700'
          }`}
        >
          <Code className="w-3.5 h-3.5" /> {htmlMode ? 'Visual Mode' : 'HTML Mode'}
        </button>
      </div>

      {htmlMode ? (
        <textarea
          rows={12}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full p-3.5 text-xs font-mono focus:outline-none"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => onChange(e.currentTarget.innerHTML)}
          className="min-h-[240px] max-h-[460px] overflow-y-auto p-4 text-sm climantra-prose focus:outline-none"
        />
      )}
    </div>
  );
}
