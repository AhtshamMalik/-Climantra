import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Download, Eye, EyeOff, Plus, Save, Search, Trash2, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSite } from '../../context/SiteContext';
import { ConfirmDialog, MediaField, useToast } from '../components/AdminUI';

function downloadCsvText(csv, filename) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ==================== 1. MENUS MANAGER ====================
export function MenusAdminPage() {
  const [menus, setMenus] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [newMenu, setNewMenu] = useState({ name: '', location: 'custom' });
  const [itemForm, setItemForm] = useState({ label: '', url: '', parent_id: '', is_visible: true });
  const [editingItem, setEditingItem] = useState(null);
  const { refreshSite } = useSite();
  const toast = useToast();

  const load = useCallback(async () => {
    const res = await api.get('/admin/menus');
    const list = res.data || [];
    setMenus(list);
    if (!activeId && list.length) setActiveId(list[0].id);
  }, [activeId]);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const current = menus.find((m) => m.id === activeId);

  const createMenu = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/menus', newMenu);
      toast.success('Menu created');
      setNewMenu({ name: '', location: 'custom' });
      await load();
      setActiveId(res.data.id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveItem = async (e) => {
    e.preventDefault();
    if (!current) return;
    try {
      const payload = {
        label: itemForm.label,
        url: itemForm.url,
        parent_id: itemForm.parent_id ? Number(itemForm.parent_id) : null,
        is_visible: Boolean(itemForm.is_visible),
      };
      if (editingItem) {
        await api.put(`/admin/menu-items/${editingItem.id}`, payload);
        toast.success('Menu item updated');
      } else {
        await api.post(`/admin/menus/${current.id}/items`, payload);
        toast.success('Menu item added');
      }
      setEditingItem(null);
      setItemForm({ label: '', url: '', parent_id: '', is_visible: true });
      await load();
      refreshSite();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const moveItem = async (idx, delta) => {
    if (!current) return;
    const list = [...current.items];
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    const [m] = list.splice(idx, 1);
    list.splice(target, 0, m);
    await api.put(`/admin/menus/${current.id}/reorder`, { orderedIds: list.map((x) => x.id) });
    await load();
    refreshSite();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-2">
          <h2 className="font-heading text-lg text-[#294145]">Website Menus</h2>
          {menus.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveId(m.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm cursor-pointer ${
                activeId === m.id ? 'border-[#6EA343] bg-[#F4F9F0] font-semibold' : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <p>{m.name}</p>
              <p className="text-[11px] text-gray-500">Location: {m.location} • {m.items?.length || 0} items</p>
            </button>
          ))}
        </div>

        <form onSubmit={createMenu} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-3">
          <h3 className="font-heading text-base text-[#294145]">Create New Menu</h3>
          <input required value={newMenu.name} onChange={(e) => setNewMenu({ ...newMenu, name: e.target.value })} placeholder="Menu Name" className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" />
          <select value={newMenu.location} onChange={(e) => setNewMenu({ ...newMenu, location: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
            <option value="header">Header</option>
            <option value="footer">Footer</option>
            <option value="custom">Custom</option>
          </select>
          <button type="submit" className="climantra-btn !rounded-xl !py-2 text-xs w-full"><Plus className="w-3.5 h-3.5" /> Create Menu</button>
        </form>
      </div>

      <div className="lg:col-span-8 space-y-4">
        {current && (
          <>
            <form onSubmit={saveItem} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-3">
              <h3 className="font-heading text-lg text-[#294145]">{editingItem ? 'Edit Menu Item' : `Add Item to "${current.name}"`}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required value={itemForm.label} onChange={(e) => setItemForm({ ...itemForm, label: e.target.value })} placeholder="Label (e.g. Services)" className="rounded-xl border border-gray-200 px-3 py-2 text-sm" />
                <input required value={itemForm.url} onChange={(e) => setItemForm({ ...itemForm, url: e.target.value })} placeholder="/services or https://..." className="rounded-xl border border-gray-200 px-3 py-2 text-sm" />
                <select value={itemForm.parent_id} onChange={(e) => setItemForm({ ...itemForm, parent_id: e.target.value })} className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
                  <option value="">Top-Level Item</option>
                  {current.items.filter((i) => i.id !== editingItem?.id).map((i) => <option key={i.id} value={i.id}>Child of: {i.label}</option>)}
                </select>
              </div>
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={Boolean(itemForm.is_visible)} onChange={(e) => setItemForm({ ...itemForm, is_visible: e.target.checked })} className="accent-[#6EA343]" /> Visible
                </label>
                <div className="flex gap-2">
                  {editingItem && <button type="button" onClick={() => { setEditingItem(null); setItemForm({ label: '', url: '', parent_id: '', is_visible: true }); }} className="px-3 py-1.5 rounded-xl border text-xs cursor-pointer">Cancel</button>}
                  <button type="submit" className="climantra-btn !rounded-xl !py-2 !px-4 text-xs">{editingItem ? 'Save Item' : 'Add Item'}</button>
                </div>
              </div>
            </form>

            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-2">
              {current.items.map((it, idx) => (
                <div key={it.id} className="flex items-center justify-between gap-2 p-3 rounded-xl border border-gray-100 hover:bg-[#F9F9F9]">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#294145]">{it.parent_id ? '↳ ' : ''}{it.label}</p>
                    <p className="text-xs font-mono text-gray-400 truncate">{it.url}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => moveItem(idx, -1)} disabled={idx === 0} className="p-1.5 rounded hover:bg-gray-200 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => moveItem(idx, 1)} disabled={idx === current.items.length - 1} className="p-1.5 rounded hover:bg-gray-200 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={async () => { await api.put(`/admin/menu-items/${it.id}`, { is_visible: !it.is_visible }); await load(); refreshSite(); }} className="p-1.5 rounded hover:bg-gray-200 cursor-pointer">
                      {it.is_visible ? <Eye className="w-3.5 h-3.5 text-[#6EA343]" /> : <EyeOff className="w-3.5 h-3.5 text-gray-400" />}
                    </button>
                    <button type="button" onClick={() => { setEditingItem(it); setItemForm({ label: it.label, url: it.url, parent_id: it.parent_id || '', is_visible: it.is_visible }); }} className="px-2 py-1 rounded bg-gray-100 text-xs cursor-pointer">Edit</button>
                    <button type="button" onClick={async () => { await api.del(`/admin/menu-items/${it.id}`); toast.success('Item deleted'); await load(); refreshSite(); }} className="p-1.5 rounded bg-red-50 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ==================== 2. CONTACT INQUIRIES ====================
export function ContactsAdminPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [viewing, setViewing] = useState(null);
  const [del, setDel] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (status) qs.set('status', status);
    const res = await api.get(`/admin/contacts?${qs.toString()}`);
    setItems(res.data || []);
  }, [search, status]);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const toggleRead = async (it) => {
    await api.patch(`/admin/contacts/${it.id}/read`, { is_read: !it.is_read });
    toast.success(`Marked as ${it.is_read ? 'unread' : 'read'}`);
    load();
  };

  const exportCsv = async () => {
    try {
      const csv = await api.get('/admin/contacts/export');
      downloadCsvText(csv, 'climantra-contact-inquiries.csv');
      toast.success('Exported CSV');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap gap-3 justify-between">
        <div className="flex flex-wrap gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search sender, email, subject..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
            <option value="">All Inquiries</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
          </select>
        </div>
        <button type="button" onClick={exportCsv} className="climantra-btn !py-2 !px-4 !rounded-xl text-xs"><Download className="w-4 h-4" /> Export CSV</button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F9F9F9] border-b text-xs uppercase text-gray-500">
            <tr><th className="py-3 px-4">Sender</th><th className="py-3 px-4">Subject</th><th className="py-3 px-4 hidden md:table-cell">Date</th><th className="py-3 px-4">Status</th><th className="py-3 px-4 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.length === 0 ? (
              <tr><td colSpan={5} className="py-10 text-center text-gray-400">No contact inquiries found.</td></tr>
            ) : (
              items.map((it) => (
                <tr key={it.id} className={!it.is_read ? 'bg-[#F4F9F0]/60' : ''}>
                  <td className="py-3 px-4"><p className="font-semibold text-[#294145]">{it.full_name}</p><p className="text-xs text-gray-500">{it.email}</p></td>
                  <td className="py-3 px-4 text-xs max-w-xs truncate">{it.subject || '(No subject)'}</td>
                  <td className="py-3 px-4 hidden md:table-cell text-xs text-gray-500">{it.created_at}</td>
                  <td className="py-3 px-4">
                    <button type="button" onClick={() => toggleRead(it)} className={`px-2.5 py-0.5 rounded-full text-xs cursor-pointer ${it.is_read ? 'bg-gray-100 text-gray-600' : 'bg-amber-100 text-amber-800 font-semibold'}`}>
                      {it.is_read ? 'Read' : 'Unread'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5">
                    <button type="button" onClick={() => setViewing(it)} className="px-2.5 py-1 rounded-lg bg-gray-100 text-xs cursor-pointer">View</button>
                    <button type="button" onClick={() => setDel(it)} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs cursor-pointer">Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {viewing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setViewing(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center"><h3 className="font-heading text-xl text-[#294145]">{viewing.subject || 'Contact Inquiry'}</h3><button type="button" onClick={() => setViewing(null)} className="cursor-pointer"><X className="w-5 h-5" /></button></div>
            <p className="text-xs text-gray-500"><strong>From:</strong> {viewing.full_name} ({viewing.email}) {viewing.phone ? `• ${viewing.phone}` : ''}</p>
            <div className="p-4 rounded-xl bg-[#F9F9F9] text-sm text-[#294145] whitespace-pre-wrap">{viewing.message}</div>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => { toggleRead(viewing); setViewing(null); }} className="climantra-btn !rounded-xl !py-2 text-xs"><Check className="w-4 h-4" /> Toggle Read</button></div>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(del)} title="Delete Inquiry" message={`Delete inquiry from ${del?.email}?`} onCancel={() => setDel(null)} onConfirm={async () => { await api.del(`/admin/contacts/${del.id}`); toast.success('Deleted'); setDel(null); load(); }} />
    </div>
  );
}

// ==================== 3. NEWSLETTER ====================
export function NewsletterAdminPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [del, setDel] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const res = await api.get(`/admin/newsletter${search ? `?search=${encodeURIComponent(search)}` : ''}`);
    setItems(res.data || []);
  }, [search]);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap gap-3 justify-between">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search subscriber email..." className="flex-1 max-w-sm rounded-xl border border-gray-200 px-3.5 py-2 text-sm" />
        <button type="button" onClick={async () => { const csv = await api.get('/admin/newsletter/export'); downloadCsvText(csv, 'climantra-newsletter.csv'); toast.success('Exported CSV'); }} className="climantra-btn !py-2 !px-4 !rounded-xl text-xs"><Download className="w-4 h-4" /> Export CSV</button>
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F9F9F9] border-b text-xs uppercase text-gray-500"><tr><th className="py-3 px-4">Email</th><th className="py-3 px-4">Source</th><th className="py-3 px-4">Subscribed</th><th className="py-3 px-4 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {items.length === 0 ? (
              <tr><td colSpan={4} className="py-10 text-center text-gray-400">No newsletter subscribers yet.</td></tr>
            ) : (
              items.map((it) => (
                <tr key={it.id}>
                  <td className="py-3 px-4 font-medium text-[#294145]">{it.email}</td>
                  <td className="py-3 px-4 text-xs capitalize">{it.source_page}</td>
                  <td className="py-3 px-4 text-xs text-gray-500">{it.subscribed_at}</td>
                  <td className="py-3 px-4 text-right"><button type="button" onClick={() => setDel(it)} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs cursor-pointer">Remove</button></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <ConfirmDialog open={Boolean(del)} title="Remove Subscriber" message={`Remove ${del?.email}?`} onCancel={() => setDel(null)} onConfirm={async () => { await api.del(`/admin/newsletter/${del.id}`); toast.success('Subscriber removed'); setDel(null); load(); }} />
    </div>
  );
}

// ==================== 4. SEO MANAGER ====================
export function SeoManagerPage() {
  const [data, setData] = useState({ pages: [], blogs: [] });
  const [editing, setEditing] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const res = await api.get('/admin/seo');
    setData(res.data || { pages: [], blogs: [] });
  }, []);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const saveSeo = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/seo/${editing.entityType}/${editing.id}`, editing);
      toast.success('SEO metadata updated');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg text-[#294145]">Dynamic SEO, Sitemap &amp; Metadata Manager</h2>
          <p className="text-xs text-gray-500">Edit SEO titles, meta descriptions, keywords, canonical URLs, Open Graph tags, and robots rules.</p>
        </div>
        <div className="flex gap-2">
          <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-xl bg-[#F4F9F0] text-[#294145] text-xs font-medium hover:bg-[#6EA343] hover:text-white">View sitemap.xml</a>
          <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-xl bg-gray-100 text-[#294145] text-xs font-medium hover:bg-gray-200">View robots.txt</a>
        </div>
      </div>

      {['pages', 'blogs'].map((group) => (
        <div key={group} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
          <div className="px-4 py-3 border-b bg-[#F9F9F9] font-heading text-base uppercase text-[#294145]">
            {group === 'pages' ? 'CMS Pages SEO' : 'Blog Articles SEO'}
          </div>
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs uppercase text-gray-500"><tr><th className="py-2.5 px-4">Item</th><th className="py-2.5 px-4">SEO Title</th><th className="py-2.5 px-4 hidden md:table-cell">Robots</th><th className="py-2.5 px-4 text-right">Edit</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {(data[group] || []).map((row) => (
                <tr key={row.id}>
                  <td className="py-3 px-4 font-semibold text-[#294145]">{row.title}<span className="block text-[11px] font-mono text-gray-400">/{row.slug}</span></td>
                  <td className="py-3 px-4 text-xs text-gray-600 max-w-xs truncate">{row.seo_title}</td>
                  <td className="py-3 px-4 hidden md:table-cell text-xs font-mono">{row.robots}</td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => setEditing({ ...row, entityType: group === 'pages' ? 'page' : 'blog' })} className="px-3 py-1 rounded-lg bg-[#6EA343] text-white text-xs cursor-pointer">Edit SEO</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-heading text-xl text-[#294145] mb-4">Edit SEO — {editing.title}</h3>
            <form onSubmit={saveSeo} className="space-y-3">
              <div><label className="block text-xs font-semibold mb-1">SEO Title</label><input value={editing.seo_title || ''} onChange={(e) => setEditing({ ...editing, seo_title: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Meta Description</label><textarea rows={2} value={editing.seo_description || ''} onChange={(e) => setEditing({ ...editing, seo_description: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Keywords</label><input value={editing.seo_keywords || ''} onChange={(e) => setEditing({ ...editing, seo_keywords: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Canonical URL</label><input value={editing.canonical_url || ''} onChange={(e) => setEditing({ ...editing, canonical_url: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Robots</label><input value={editing.robots || 'index, follow'} onChange={(e) => setEditing({ ...editing, robots: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="block text-xs font-semibold mb-1">Open Graph Title</label><input value={editing.og_title || ''} onChange={(e) => setEditing({ ...editing, og_title: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Open Graph Description</label><textarea rows={2} value={editing.og_description || ''} onChange={(e) => setEditing({ ...editing, og_description: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <MediaField label="Open Graph Image" valueUrl={editing.og_image_url} onPick={(m) => setEditing({ ...editing, og_image_media_id: m.id, og_image_url: m.url })} />
              <div className="flex justify-end gap-2 pt-3"><button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border text-sm cursor-pointer">Cancel</button><button type="submit" className="climantra-btn !rounded-xl !py-2 text-sm">Save SEO</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== 5. GLOBAL WEBSITE SETTINGS ====================
export function WebsiteSettingsPage() {
  const [settings, setSettings] = useState(null);
  const [tab, setTab] = useState('branding');
  const [saving, setSaving] = useState(false);
  const { refreshSite } = useSite();
  const toast = useToast();

  useEffect(() => {
    api.get('/admin/settings').then((res) => setSettings(res.data || {})).catch((e) => toast.error(e.message));
  }, [toast]);

  if (!settings) return <p className="text-sm text-gray-400">Loading settings...</p>;

  const cur = settings[tab] || {};
  const setField = (key, val) => setSettings({ ...settings, [tab]: { ...cur, [key]: val } });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/admin/settings/${tab}`, settings[tab]);
      await refreshSite();
      toast.success(`Saved "${tab}" settings & updated live public website!`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-gray-100 shadow-sm">
        {['branding', 'header', 'footer', 'contact', 'design'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wide cursor-pointer ${
              tab === t ? 'bg-[#6EA343] text-white' : 'text-[#294145] hover:bg-gray-100'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4 max-w-3xl">
        {tab === 'branding' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="block text-xs font-semibold mb-1">Website Name</label><input value={cur.siteName || ''} onChange={(e) => setField('siteName', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Tagline</label><input value={cur.tagline || ''} onChange={(e) => setField('tagline', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <MediaField label="Primary Logo" valueUrl={cur.primaryLogoUrl} onPick={(m) => setSettings({ ...settings, branding: { ...cur, primaryLogoMediaId: m.id, primaryLogoUrl: m.url } })} />
              <MediaField label="Alternative Logo" valueUrl={cur.altLogoUrl} onPick={(m) => setSettings({ ...settings, branding: { ...cur, altLogoMediaId: m.id, altLogoUrl: m.url } })} />
              <MediaField label="Favicon" valueUrl={cur.faviconUrl} onPick={(m) => setSettings({ ...settings, branding: { ...cur, faviconMediaId: m.id, faviconUrl: m.url } })} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Primary Color</label><input type="color" value={cur.primaryColor || '#6EA343'} onChange={(e) => setField('primaryColor', e.target.value)} className="w-full h-10 rounded-lg border" /></div>
              <div><label className="block text-xs font-semibold mb-1">Secondary Color</label><input type="color" value={cur.secondaryColor || '#294145'} onChange={(e) => setField('secondaryColor', e.target.value)} className="w-full h-10 rounded-lg border" /></div>
              <div><label className="block text-xs font-semibold mb-1">Heading Font</label><input value={cur.headingFont || 'Oswald'} onChange={(e) => setField('headingFont', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Body Font</label><input value={cur.bodyFont || 'Poppins'} onChange={(e) => setField('bodyFont', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
            </div>
          </>
        )}

        {tab === 'header' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div><label className="block text-xs font-semibold mb-1">Header Background</label><input type="color" value={cur.backgroundColor || '#FFFFFF'} onChange={(e) => setField('backgroundColor', e.target.value)} className="w-full h-10 rounded-lg border" /></div>
              <div><label className="block text-xs font-semibold mb-1">Text Color</label><input type="color" value={cur.textColor || '#0E0E0E'} onChange={(e) => setField('textColor', e.target.value)} className="w-full h-10 rounded-lg border" /></div>
              <div><label className="block text-xs font-semibold mb-1">Active Link Color</label><input type="color" value={cur.activeColor || '#6EA343'} onChange={(e) => setField('activeColor', e.target.value)} className="w-full h-10 rounded-lg border" /></div>
            </div>
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={cur.sticky !== false} onChange={(e) => setField('sticky', e.target.checked)} className="accent-[#6EA343]" /> Sticky Header</label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={cur.showSocialIcons !== false} onChange={(e) => setField('showSocialIcons', e.target.checked)} className="accent-[#6EA343]" /> Show Social Icons</label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={cur.showSearch !== false} onChange={(e) => setField('showSearch', e.target.checked)} className="accent-[#6EA343]" /> Show Search</label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={Boolean(cur.showCta)} onChange={(e) => setField('showCta', e.target.checked)} className="accent-[#6EA343]" /> Show Header CTA Button</label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Header CTA Label</label><input value={cur.ctaLabel || ''} onChange={(e) => setField('ctaLabel', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Header CTA URL</label><input value={cur.ctaUrl || ''} onChange={(e) => setField('ctaUrl', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
            </div>
          </div>
        )}

        {tab === 'footer' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <MediaField label="Footer Logo" valueUrl={cur.logoUrl} onPick={(m) => setSettings({ ...settings, footer: { ...cur, logoMediaId: m.id, logoUrl: m.url } })} />
              <MediaField label="Footer Background Pattern" valueUrl={cur.backgroundImageUrl} onPick={(m) => setSettings({ ...settings, footer: { ...cur, backgroundImageMediaId: m.id, backgroundImageUrl: m.url } })} />
            </div>
            <div><label className="block text-xs font-semibold mb-1">Footer Tagline</label><input value={cur.tagline || ''} onChange={(e) => setField('tagline', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
            <div><label className="block text-xs font-semibold mb-1">Footer Description</label><textarea rows={3} value={cur.description || ''} onChange={(e) => setField('description', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
            <div><label className="block text-xs font-semibold mb-1">Why Choose Climantra Items (one per line)</label><textarea rows={5} value={(cur.whyChooseItems || []).join('\n')} onChange={(e) => setField('whyChooseItems', e.target.value.split('\n').filter(Boolean))} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Footer Background Color</label><input type="color" value={cur.backgroundColor || '#294145'} onChange={(e) => setField('backgroundColor', e.target.value)} className="w-full h-10 rounded-lg border" /></div>
              <div><label className="block text-xs font-semibold mb-1">Copyright Text</label><input value={cur.copyrightText || ''} onChange={(e) => setField('copyrightText', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
            </div>
          </div>
        )}

        {tab === 'contact' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Email</label><input value={cur.email || ''} onChange={(e) => setField('email', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Primary Phone</label><input value={cur.phone || ''} onChange={(e) => setField('phone', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Secondary Phone</label><input value={cur.secondaryPhone || ''} onChange={(e) => setField('secondaryPhone', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Address</label><input value={cur.address || ''} onChange={(e) => setField('address', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
            </div>
            <div><label className="block text-xs font-semibold mb-1">Google Maps Embed URL</label><input value={cur.googleMapsUrl || ''} onChange={(e) => setField('googleMapsUrl', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {['facebook', 'instagram', 'linkedin', 'whatsapp', 'youtube'].map((net) => (
                <div key={net}>
                  <label className="block text-xs font-semibold mb-1 capitalize">{net} URL</label>
                  <input value={cur.social?.[net] || ''} onChange={(e) => setField('social', { ...(cur.social || {}), [net]: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" />
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'design' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="block text-xs font-semibold mb-1">Primary Color</label><input type="color" value={cur.primaryColor || '#6EA343'} onChange={(e) => setField('primaryColor', e.target.value)} className="w-full h-10 rounded-lg border" /></div>
            <div><label className="block text-xs font-semibold mb-1">Secondary Color</label><input type="color" value={cur.secondaryColor || '#294145'} onChange={(e) => setField('secondaryColor', e.target.value)} className="w-full h-10 rounded-lg border" /></div>
            <div><label className="block text-xs font-semibold mb-1">Button Radius</label><input value={cur.buttonRadius || '20px'} onChange={(e) => setField('buttonRadius', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
            <div><label className="block text-xs font-semibold mb-1">Container Max Width</label><input value={cur.containerWidth || '1140px'} onChange={(e) => setField('containerWidth', e.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
          </div>
        )}

        <div className="pt-3 border-t border-gray-100">
          <button type="submit" disabled={saving} className="climantra-btn !rounded-xl !py-2.5 text-sm">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Global Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ==================== 6. ADMIN USERS (SUPER_ADMIN) ====================
export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [modal, setModal] = useState(null);
  const [del, setDel] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const res = await api.get('/admin/users');
    setUsers(res.data || []);
  }, []);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (modal.id) {
        const payload = { name: modal.name, status: modal.status, role_name: modal.role_name };
        if (modal.password) payload.password = modal.password;
        await api.put(`/admin/users/${modal.id}`, payload);
        toast.success('Admin user updated');
      } else {
        await api.post('/admin/users', modal);
        toast.success('Admin user created');
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <button type="button" onClick={() => setModal({ name: '', email: '', password: '', role_name: 'EDITOR', status: 'active' })} className="climantra-btn !py-2 !px-4 !rounded-xl text-xs">
          <Plus className="w-4 h-4" /> Add Admin User
        </button>
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F9F9F9] border-b text-xs uppercase text-gray-500"><tr><th className="py-3 px-4">Name</th><th className="py-3 px-4">Email</th><th className="py-3 px-4">Role</th><th className="py-3 px-4">Status</th><th className="py-3 px-4 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4 font-semibold text-[#294145]">{u.name}</td>
                <td className="py-3 px-4 text-xs">{u.email}</td>
                <td className="py-3 px-4"><span className="px-2.5 py-0.5 rounded-full bg-[#F4F9F0] text-[#294145] text-xs font-semibold">{u.roles?.[0]?.name || 'ADMIN'}</span></td>
                <td className="py-3 px-4 text-xs capitalize">{u.status}</td>
                <td className="py-3 px-4 text-right space-x-1.5">
                  <button type="button" onClick={() => setModal({ id: u.id, name: u.name, email: u.email, role_name: u.roles?.[0]?.name || 'ADMIN', status: u.status, password: '' })} className="px-2.5 py-1 rounded-lg bg-gray-100 text-xs cursor-pointer">Edit</button>
                  <button type="button" onClick={() => setDel(u)} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs cursor-pointer">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-heading text-xl text-[#294145] mb-4">{modal.id ? 'Edit Admin User' : 'Create Admin User'}</h2>
            <form onSubmit={save} className="space-y-3">
              <div><label className="block text-xs font-semibold mb-1">Full Name *</label><input required value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              {!modal.id && <div><label className="block text-xs font-semibold mb-1">Email *</label><input type="email" required value={modal.email} onChange={(e) => setModal({ ...modal, email: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>}
              <div><label className="block text-xs font-semibold mb-1">{modal.id ? 'New Password (leave blank to keep)' : 'Password (min 8 chars) *'}</label><input type="password" required={!modal.id} minLength={modal.password ? 8 : undefined} value={modal.password} onChange={(e) => setModal({ ...modal, password: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Role</label><select value={modal.role_name} onChange={(e) => setModal({ ...modal, role_name: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"><option value="SUPER_ADMIN">SUPER_ADMIN</option><option value="ADMIN">ADMIN</option><option value="EDITOR">EDITOR</option></select></div>
                <div><label className="block text-xs font-semibold mb-1">Status</label><select value={modal.status} onChange={(e) => setModal({ ...modal, status: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
              </div>
              <div className="flex justify-end gap-2 pt-3"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border text-sm cursor-pointer">Cancel</button><button type="submit" className="climantra-btn !rounded-xl !py-2 text-sm">Save User</button></div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(del)} title="Deactivate Admin User" message={`Deactivate ${del?.email}?`} onCancel={() => setDel(null)} onConfirm={async () => { await api.del(`/admin/users/${del.id}`); toast.success('User removed'); setDel(null); load(); }} />
    </div>
  );
}

// ==================== 7. ACTIVITY LOGS ====================
export function ActivityLogsPage() {
  const [data, setData] = useState({ items: [], page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const qs = new URLSearchParams({ page: String(page), limit: '25', module: moduleFilter });
    if (search) qs.set('search', search);
    api.get(`/admin/activity-logs?${qs.toString()}`).then((res) => setData(res.data || { items: [], page: 1, totalPages: 1 }));
  }, [page, search, moduleFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap gap-3">
        <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search logs..." className="flex-1 max-w-sm rounded-xl border border-gray-200 px-3.5 py-2 text-sm" />
        <select value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }} className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
          <option value="all">All Modules</option>
          {['auth', 'pages', 'sections', 'media', 'services', 'experts', 'volunteers', 'trainings', 'blogs', 'menus', 'settings', 'seo', 'users'].map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#F9F9F9] border-b text-xs uppercase text-gray-500"><tr><th className="py-3 px-4">Time</th><th className="py-3 px-4">Admin</th><th className="py-3 px-4">Module</th><th className="py-3 px-4">Summary</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {data.items.map((l) => (
              <tr key={l.id}>
                <td className="py-2.5 px-4 text-xs text-gray-500 whitespace-nowrap">{l.created_at}</td>
                <td className="py-2.5 px-4 text-xs font-medium">{l.admin_email || 'System'}</td>
                <td className="py-2.5 px-4"><span className="px-2 py-0.5 rounded bg-[#F4F9F0] text-[#294145] text-[11px] font-mono">{l.module}:{l.action}</span></td>
                <td className="py-2.5 px-4 text-xs text-gray-700">{l.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 rounded-xl bg-white border text-xs disabled:opacity-40 cursor-pointer">Prev</button>
          <span className="px-3 py-1.5 text-xs">Page {data.page} of {data.totalPages}</span>
          <button type="button" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 rounded-xl bg-white border text-xs disabled:opacity-40 cursor-pointer">Next</button>
        </div>
      )}
    </div>
  );
}

// ==================== 8. PROFILE & CHANGE PASSWORD ====================
export function ChangePasswordPage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const toast = useToast();

  const updateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/profile', { name });
      setUser(res.data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast.error('New passwords do not match');
    try {
      await api.post('/auth/change-password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success('Password changed successfully');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
      <form onSubmit={updateProfile} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
        <h2 className="font-heading text-xl text-[#294145]">Admin Profile</h2>
        <div><label className="block text-xs font-semibold mb-1">Full Name</label><input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm" /></div>
        <div><label className="block text-xs font-semibold mb-1">Email</label><input disabled value={user?.email || ''} className="w-full rounded-xl border border-gray-100 bg-gray-50 px-3.5 py-2 text-sm text-gray-500" /></div>
        <div><label className="block text-xs font-semibold mb-1">Assigned Role</label><input disabled value={user?.roles?.join(', ') || ''} className="w-full rounded-xl border border-gray-100 bg-gray-50 px-3.5 py-2 text-sm text-[#6EA343] font-semibold" /></div>
        <button type="submit" className="climantra-btn !rounded-xl !py-2.5 text-sm">Save Profile</button>
      </form>

      <form onSubmit={changePassword} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
        <h2 className="font-heading text-xl text-[#294145]">Change Password</h2>
        <div><label className="block text-xs font-semibold mb-1">Current Password</label><input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm" /></div>
        <div><label className="block text-xs font-semibold mb-1">New Password (min 8 chars)</label><input type="password" required minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm" /></div>
        <div><label className="block text-xs font-semibold mb-1">Confirm New Password</label><input type="password" required minLength={8} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm" /></div>
        <button type="submit" className="climantra-btn !rounded-xl !py-2.5 text-sm">Update Password</button>
      </form>
    </div>
  );
}
