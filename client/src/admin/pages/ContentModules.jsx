import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Search, Star, Trash2, X } from 'lucide-react';
import api from '../../services/api';
import { ConfirmDialog, MediaField, RichTextEditor, useToast } from '../components/AdminUI';

function CrudHeader({ search, setSearch, onAdd, addLabel, placeholder = 'Search...' }) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
      <div className="relative flex-1 max-w-sm">
        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#6EA343]"
        />
      </div>
      <button type="button" onClick={onAdd} className="climantra-btn !py-2.5 !px-4 !rounded-xl text-sm">
        <Plus className="w-4 h-4" /> {addLabel}
      </button>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
        status === 'published' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
      }`}
    >
      {status}
    </span>
  );
}

// ==================== 1. SERVICES ====================
export function ServicesAdminPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [del, setDel] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const res = await api.get(`/admin/services${search ? `?search=${encodeURIComponent(search)}` : ''}`);
    setItems(res.data || []);
  }, [search]);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const empty = {
    title: '', slug: '', short_description: '', description: '', featuresText: '',
    featured_media_id: null, featured_image_url: '', icon: 'Leaf', category: 'Consultancy',
    external_url: '', display_order: 0, status: 'published',
  };

  const openEdit = (it) =>
    setModal({ ...it, featuresText: (it.features || []).join('\n') });

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: modal.title,
        slug: modal.slug || undefined,
        short_description: modal.short_description,
        description: modal.description,
        features: (modal.featuresText || '').split('\n').map((s) => s.trim()).filter(Boolean),
        featured_media_id: modal.featured_media_id || null,
        icon: modal.icon,
        category: modal.category,
        external_url: modal.external_url,
        display_order: Number(modal.display_order || 0),
        status: modal.status,
      };
      if (modal.id) {
        await api.put(`/admin/services/${modal.id}`, payload);
        toast.success('Service updated');
      } else {
        await api.post('/admin/services', payload);
        toast.success('Service created');
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <CrudHeader search={search} setSearch={setSearch} onAdd={() => setModal(empty)} addLabel="Add Service" placeholder="Search services..." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((it) => (
          <div key={it.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            <div className="h-36 bg-gray-100 relative">
              {it.featured_image_url && <img src={it.featured_image_url} alt={it.title} className="w-full h-full object-cover" />}
              <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#294145]/90 text-white text-[10px]">{it.category}</span>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-heading text-lg text-[#294145]">{it.title}</h3>
                  <StatusBadge status={it.status} />
                </div>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{it.short_description}</p>
              </div>
              <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-100">
                <button type="button" onClick={() => openEdit(it)} className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /> Edit</button>
                <button type="button" onClick={() => setDel(it)} className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-heading text-xl text-[#294145]">{modal.id ? 'Edit Service' : 'Add Service'}</h2>
              <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Title *</label><input required value={modal.title} onChange={(e) => setModal({ ...modal, title: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Category</label><input value={modal.category} onChange={(e) => setModal({ ...modal, category: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="block text-xs font-semibold mb-1">Short Description</label><input value={modal.short_description} onChange={(e) => setModal({ ...modal, short_description: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Full Description</label><textarea rows={3} value={modal.description} onChange={(e) => setModal({ ...modal, description: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Deliverables / Bullet Points (one per line)</label><textarea rows={4} value={modal.featuresText} onChange={(e) => setModal({ ...modal, featuresText: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <MediaField label="Featured Image" valueUrl={modal.featured_image_url} onPick={(m) => setModal({ ...modal, featured_media_id: m.id, featured_image_url: m.url })} onClear={() => setModal({ ...modal, featured_media_id: null, featured_image_url: '' })} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div><label className="block text-xs font-semibold mb-1">External Link (optional)</label><input value={modal.external_url || ''} onChange={(e) => setModal({ ...modal, external_url: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Display Order</label><input type="number" value={modal.display_order} onChange={(e) => setModal({ ...modal, display_order: Number(e.target.value) })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Status</label><select value={modal.status} onChange={(e) => setModal({ ...modal, status: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"><option value="published">Published</option><option value="draft">Draft</option></select></div>
              </div>
              <div className="flex justify-end gap-2 pt-3"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border text-sm cursor-pointer">Cancel</button><button type="submit" className="climantra-btn !rounded-xl !py-2 text-sm">Save Service</button></div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(del)} title="Delete Service" message={`Delete "${del?.title}"?`} onCancel={() => setDel(null)} onConfirm={async () => { await api.del(`/admin/services/${del.id}`); toast.success('Service deleted'); setDel(null); load(); }} />
    </div>
  );
}

// ==================== 2. EXPERTS ====================
export function ExpertsAdminPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [del, setDel] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const res = await api.get(`/admin/experts${search ? `?search=${encodeURIComponent(search)}` : ''}`);
    setItems(res.data || []);
  }, [search]);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const empty = {
    full_name: '', designation: '', location: '', biography: '', expertise: '', experience: '',
    profile_media_id: null, profile_image_url: '', linkedin: '', is_featured: false, display_order: 0, status: 'published',
  };

  const openEdit = (it) => setModal({ ...it, linkedin: it.social_links?.linkedin || '' });

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        full_name: modal.full_name,
        designation: modal.designation,
        location: modal.location,
        biography: modal.biography,
        expertise: modal.expertise,
        experience: modal.experience,
        profile_media_id: modal.profile_media_id || null,
        social_links: modal.linkedin ? { linkedin: modal.linkedin } : {},
        is_featured: Boolean(modal.is_featured),
        display_order: Number(modal.display_order || 0),
        status: modal.status,
      };
      if (modal.id) {
        await api.put(`/admin/experts/${modal.id}`, payload);
        toast.success('Expert updated');
      } else {
        await api.post('/admin/experts', payload);
        toast.success('Expert created');
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <CrudHeader search={search} setSearch={setSearch} onAdd={() => setModal(empty)} addLabel="Add Expert" placeholder="Search experts..." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((it) => (
          <div key={it.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            <div className="h-44 bg-gray-100 relative">
              {it.profile_image_url && <img src={it.profile_image_url} alt={it.full_name} className="w-full h-full object-cover object-top" />}
              {it.is_featured && <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#6EA343] text-white text-[10px]">Featured</span>}
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-heading text-lg text-[#294145]">{it.full_name}</h3>
                  <StatusBadge status={it.status} />
                </div>
                <p className="text-xs text-[#6EA343] mt-0.5">{it.designation}</p>
                {it.location && <p className="text-[11px] text-gray-400 mt-0.5">{it.location}</p>}
              </div>
              <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-100">
                <button type="button" onClick={() => openEdit(it)} className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs cursor-pointer">Edit</button>
                <button type="button" onClick={() => setDel(it)} className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs cursor-pointer">Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-heading text-xl text-[#294145]">{modal.id ? 'Edit Expert' : 'Add Expert'}</h2>
              <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Full Name *</label><input required value={modal.full_name} onChange={(e) => setModal({ ...modal, full_name: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Location</label><input value={modal.location} onChange={(e) => setModal({ ...modal, location: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              </div>
              <div><label className="block text-xs font-semibold mb-1">Designation *</label><input required value={modal.designation} onChange={(e) => setModal({ ...modal, designation: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Biography</label><textarea rows={3} value={modal.biography} onChange={(e) => setModal({ ...modal, biography: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Expertise</label><input value={modal.expertise} onChange={(e) => setModal({ ...modal, expertise: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">LinkedIn URL</label><input value={modal.linkedin} onChange={(e) => setModal({ ...modal, linkedin: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              </div>
              <MediaField label="Profile Image" valueUrl={modal.profile_image_url} onPick={(m) => setModal({ ...modal, profile_media_id: m.id, profile_image_url: m.url })} onClear={() => setModal({ ...modal, profile_media_id: null, profile_image_url: '' })} />
              <div className="grid grid-cols-3 gap-3 items-center">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"><input type="checkbox" checked={Boolean(modal.is_featured)} onChange={(e) => setModal({ ...modal, is_featured: e.target.checked })} className="accent-[#6EA343]" /> Featured on Home</label>
                <div><label className="block text-xs font-semibold mb-1">Order</label><input type="number" value={modal.display_order} onChange={(e) => setModal({ ...modal, display_order: Number(e.target.value) })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Status</label><select value={modal.status} onChange={(e) => setModal({ ...modal, status: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"><option value="published">Published</option><option value="draft">Draft</option></select></div>
              </div>
              <div className="flex justify-end gap-2 pt-3"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border text-sm cursor-pointer">Cancel</button><button type="submit" className="climantra-btn !rounded-xl !py-2 text-sm">Save Expert</button></div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(del)} title="Delete Expert" message={`Delete "${del?.full_name}"?`} onCancel={() => setDel(null)} onConfirm={async () => { await api.del(`/admin/experts/${del.id}`); toast.success('Expert deleted'); setDel(null); load(); }} />
    </div>
  );
}

// ==================== 3. VOLUNTEERS ====================
export function VolunteersAdminPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [del, setDel] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const res = await api.get(`/admin/volunteers${search ? `?search=${encodeURIComponent(search)}` : ''}`);
    setItems(res.data || []);
  }, [search]);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const empty = { name: '', position: 'Volunteer', description: '', profile_media_id: null, profile_image_url: '', is_featured: false, display_order: 0, status: 'published' };

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: modal.name,
        position: modal.position,
        description: modal.description,
        profile_media_id: modal.profile_media_id || null,
        is_featured: Boolean(modal.is_featured),
        display_order: Number(modal.display_order || 0),
        status: modal.status,
      };
      if (modal.id) {
        await api.put(`/admin/volunteers/${modal.id}`, payload);
        toast.success('Volunteer updated');
      } else {
        await api.post('/admin/volunteers', payload);
        toast.success('Volunteer added');
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <CrudHeader search={search} setSearch={setSearch} onAdd={() => setModal(empty)} addLabel="Add Volunteer" placeholder="Search volunteers..." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((it) => (
          <div key={it.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            <div className="h-44 bg-gray-100">{it.profile_image_url && <img src={it.profile_image_url} alt={it.name} className="w-full h-full object-cover object-top" />}</div>
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start gap-2"><h3 className="font-heading text-lg text-[#294145]">{it.name}</h3><StatusBadge status={it.status} /></div>
                <p className="text-xs text-[#6EA343]">{it.position}</p>
              </div>
              <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-100">
                <button type="button" onClick={() => setModal(it)} className="px-2.5 py-1 rounded-lg bg-gray-100 text-xs cursor-pointer">Edit</button>
                <button type="button" onClick={() => setDel(it)} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs cursor-pointer">Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-heading text-xl text-[#294145] mb-4">{modal.id ? 'Edit Volunteer' : 'Add Volunteer'}</h2>
            <form onSubmit={save} className="space-y-3">
              <div><label className="block text-xs font-semibold mb-1">Name *</label><input required value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Position</label><input value={modal.position} onChange={(e) => setModal({ ...modal, position: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Description</label><textarea rows={2} value={modal.description} onChange={(e) => setModal({ ...modal, description: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <MediaField label="Profile Image" valueUrl={modal.profile_image_url} onPick={(m) => setModal({ ...modal, profile_media_id: m.id, profile_image_url: m.url })} onClear={() => setModal({ ...modal, profile_media_id: null, profile_image_url: '' })} />
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Display Order</label><input type="number" value={modal.display_order} onChange={(e) => setModal({ ...modal, display_order: Number(e.target.value) })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Status</label><select value={modal.status} onChange={(e) => setModal({ ...modal, status: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"><option value="published">Published</option><option value="draft">Draft</option></select></div>
              </div>
              <div className="flex justify-end gap-2 pt-3"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border text-sm cursor-pointer">Cancel</button><button type="submit" className="climantra-btn !rounded-xl !py-2 text-sm">Save Volunteer</button></div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(del)} title="Delete Volunteer" message={`Delete "${del?.name}"?`} onCancel={() => setDel(null)} onConfirm={async () => { await api.del(`/admin/volunteers/${del.id}`); toast.success('Volunteer deleted'); setDel(null); load(); }} />
    </div>
  );
}

// ==================== 4. TRAININGS ====================
export function TrainingsAdminPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [del, setDel] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const res = await api.get(`/admin/trainings${search ? `?search=${encodeURIComponent(search)}` : ''}`);
    setItems(res.data || []);
  }, [search]);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const empty = {
    title: '', description: '', featured_media_id: null, featured_image_url: '', brochure_media_id: null, brochure_url: '',
    event_date: '', schedule_text: '', location: 'Lahore (Online/Onsite)', registration_url: '', category: 'Professional Training', display_order: 0, status: 'published',
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: modal.title,
        description: modal.description,
        featured_media_id: modal.featured_media_id || null,
        brochure_media_id: modal.brochure_media_id || null,
        event_date: modal.event_date,
        schedule_text: modal.schedule_text,
        location: modal.location,
        registration_url: modal.registration_url,
        category: modal.category,
        display_order: Number(modal.display_order || 0),
        status: modal.status,
      };
      if (modal.id) {
        await api.put(`/admin/trainings/${modal.id}`, payload);
        toast.success('Training updated');
      } else {
        await api.post('/admin/trainings', payload);
        toast.success('Training created');
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <CrudHeader search={search} setSearch={setSearch} onAdd={() => setModal(empty)} addLabel="Add Training" placeholder="Search trainings..." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((it) => (
          <div key={it.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
            <div className="h-36 bg-gray-100">{it.featured_image_url && <img src={it.featured_image_url} alt={it.title} className="w-full h-full object-cover" />}</div>
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex justify-between gap-2"><h3 className="font-heading text-lg text-[#294145] leading-snug">{it.title}</h3><StatusBadge status={it.status} /></div>
                <p className="text-xs text-[#6EA343] mt-1">{it.schedule_text || it.event_date}</p>
                <p className="text-xs text-gray-500 mt-0.5">{it.location}</p>
              </div>
              <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-100">
                <button type="button" onClick={() => setModal(it)} className="px-3 py-1 rounded-lg bg-gray-100 text-xs cursor-pointer">Edit</button>
                <button type="button" onClick={() => setDel(it)} className="px-3 py-1 rounded-lg bg-red-50 text-red-600 text-xs cursor-pointer">Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-heading text-xl text-[#294145] mb-4">{modal.id ? 'Edit Training' : 'Add Training'}</h2>
            <form onSubmit={save} className="space-y-3">
              <div><label className="block text-xs font-semibold mb-1">Training Title *</label><input required value={modal.title} onChange={(e) => setModal({ ...modal, title: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Description</label><textarea rows={3} value={modal.description} onChange={(e) => setModal({ ...modal, description: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Event Date</label><input type="date" value={modal.event_date || ''} onChange={(e) => setModal({ ...modal, event_date: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Schedule Display Text</label><input value={modal.schedule_text} onChange={(e) => setModal({ ...modal, schedule_text: e.target.value })} placeholder="e.g. 25 July 2026 • 11 AM PKT" className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Location</label><input value={modal.location} onChange={(e) => setModal({ ...modal, location: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Registration URL</label><input value={modal.registration_url} onChange={(e) => setModal({ ...modal, registration_url: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <MediaField label="Featured Image" valueUrl={modal.featured_image_url} onPick={(m) => setModal({ ...modal, featured_media_id: m.id, featured_image_url: m.url })} onClear={() => setModal({ ...modal, featured_media_id: null, featured_image_url: '' })} />
                <MediaField label="PDF Brochure (Optional)" onlyImages={false} valueUrl={modal.brochure_url} onPick={(m) => setModal({ ...modal, brochure_media_id: m.id, brochure_url: m.url })} onClear={() => setModal({ ...modal, brochure_media_id: null, brochure_url: '' })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Category</label><input value={modal.category} onChange={(e) => setModal({ ...modal, category: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Status</label><select value={modal.status} onChange={(e) => setModal({ ...modal, status: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"><option value="published">Published</option><option value="draft">Draft</option></select></div>
              </div>
              <div className="flex justify-end gap-2 pt-3"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border text-sm cursor-pointer">Cancel</button><button type="submit" className="climantra-btn !rounded-xl !py-2 text-sm">Save Training</button></div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(del)} title="Delete Training" message={`Delete "${del?.title}"?`} onCancel={() => setDel(null)} onConfirm={async () => { await api.del(`/admin/trainings/${del.id}`); toast.success('Training deleted'); setDel(null); load(); }} />
    </div>
  );
}

// ==================== 5. BLOGS ====================
export function BlogsAdminPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [del, setDel] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const [bRes, cRes] = await Promise.all([
      api.get(`/admin/blogs${search ? `?search=${encodeURIComponent(search)}` : ''}`),
      api.get('/admin/categories'),
    ]);
    setItems(bRes.data || []);
    setCategories(cRes.data || []);
  }, [search]);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const empty = {
    title: '', slug: '', excerpt: '', content_html: '<p>Write your article here...</p>',
    featured_media_id: null, featured_image_url: '', author_name: 'Climantra Editorial Team',
    category_id: '', tagsText: '', meta_title: '', meta_description: '', status: 'draft',
  };

  const openEdit = (it) =>
    setModal({
      ...it,
      category_id: it.category_id || '',
      tagsText: (it.tags || []).map((t) => t.name).join(', '),
    });

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: modal.title,
        slug: modal.slug || undefined,
        excerpt: modal.excerpt,
        content_html: modal.content_html,
        featured_media_id: modal.featured_media_id || null,
        author_name: modal.author_name,
        category_id: modal.category_id ? Number(modal.category_id) : null,
        tags: (modal.tagsText || '').split(',').map((s) => s.trim()).filter(Boolean),
        meta_title: modal.meta_title,
        meta_description: modal.meta_description,
        status: modal.status,
      };
      if (modal.id) {
        await api.put(`/admin/blogs/${modal.id}`, payload);
        toast.success('Blog post updated');
      } else {
        await api.post('/admin/blogs', payload);
        toast.success('Blog post created');
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <CrudHeader search={search} setSearch={setSearch} onAdd={() => setModal(empty)} addLabel="New Blog Post" placeholder="Search articles..." />
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F9F9F9] border-b border-gray-100 text-xs uppercase text-gray-500">
            <tr>
              <th className="py-3 px-4">Article</th>
              <th className="py-3 px-4 hidden md:table-cell">Category</th>
              <th className="py-3 px-4 hidden sm:table-cell">Author</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((b) => (
              <tr key={b.id} className="hover:bg-[#F4F9F0]/40">
                <td className="py-3 px-4">
                  <p className="font-semibold text-[#294145]">{b.title}</p>
                  <p className="text-xs text-gray-400 font-mono">/blog/{b.slug}</p>
                </td>
                <td className="py-3 px-4 hidden md:table-cell text-xs">{b.category_name || 'Uncategorized'}</td>
                <td className="py-3 px-4 hidden sm:table-cell text-xs">{b.author_name}</td>
                <td className="py-3 px-4"><StatusBadge status={b.status} /></td>
                <td className="py-3 px-4 text-right space-x-1.5">
                  <button type="button" onClick={() => openEdit(b)} className="px-2.5 py-1 rounded-lg bg-gray-100 text-xs cursor-pointer">Edit</button>
                  <button type="button" onClick={() => setDel(b)} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs cursor-pointer">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-heading text-2xl text-[#294145]">{modal.id ? 'Edit Blog Post' : 'New Blog Post'}</h2>
              <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={save} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Title *</label><input required value={modal.title} onChange={(e) => setModal({ ...modal, title: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">URL Slug</label><input value={modal.slug} onChange={(e) => setModal({ ...modal, slug: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-mono" /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Author</label><input value={modal.author_name} onChange={(e) => setModal({ ...modal, author_name: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select value={modal.category_id} onChange={(e) => setModal({ ...modal, category_id: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
                    <option value="">Uncategorized</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div><label className="block text-xs font-semibold mb-1">Status</label><select value={modal.status} onChange={(e) => setModal({ ...modal, status: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"><option value="draft">Draft</option><option value="published">Published</option></select></div>
              </div>
              <div><label className="block text-xs font-semibold mb-1">Tags (comma separated)</label><input value={modal.tagsText} onChange={(e) => setModal({ ...modal, tagsText: e.target.value })} placeholder="ESG, Climate Action, Sustainability" className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Excerpt</label><textarea rows={2} value={modal.excerpt} onChange={(e) => setModal({ ...modal, excerpt: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Article Content (Rich Text)</label><RichTextEditor value={modal.content_html} onChange={(html) => setModal({ ...modal, content_html: html })} /></div>
              <MediaField label="Featured Image" valueUrl={modal.featured_image_url} onPick={(m) => setModal({ ...modal, featured_media_id: m.id, featured_image_url: m.url })} onClear={() => setModal({ ...modal, featured_media_id: null, featured_image_url: '' })} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Meta Title</label><input value={modal.meta_title || ''} onChange={(e) => setModal({ ...modal, meta_title: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Meta Description</label><input value={modal.meta_description || ''} onChange={(e) => setModal({ ...modal, meta_description: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              </div>
              <div className="flex justify-end gap-2 pt-3"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border text-sm cursor-pointer">Cancel</button><button type="submit" className="climantra-btn !rounded-xl !py-2 text-sm">Save Article</button></div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(del)} title="Delete Blog Post" message={`Delete "${del?.title}"?`} onCancel={() => setDel(null)} onConfirm={async () => { await api.del(`/admin/blogs/${del.id}`); toast.success('Blog deleted'); setDel(null); load(); }} />
    </div>
  );
}

// ==================== 6. CATEGORIES ====================
export function CategoriesAdminPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [editing, setEditing] = useState(null);
  const [del, setDel] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const res = await api.get('/admin/categories');
    setItems(res.data || []);
  }, []);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/categories/${editing.id}`, form);
        toast.success('Category updated');
      } else {
        await api.post('/admin/categories', form);
        toast.success('Category created');
      }
      setEditing(null);
      setForm({ name: '', description: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm h-fit">
        <h2 className="font-heading text-lg text-[#294145] mb-4">{editing ? 'Edit Category' : 'Add Blog Category'}</h2>
        <form onSubmit={save} className="space-y-3">
          <div><label className="block text-xs font-semibold mb-1">Category Name *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-semibold mb-1">Description</label><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
          <div className="flex gap-2">
            <button type="submit" className="climantra-btn !rounded-xl !py-2 text-sm flex-1">{editing ? 'Update' : 'Create Category'}</button>
            {editing && <button type="button" onClick={() => { setEditing(null); setForm({ name: '', description: '' }); }} className="px-3 py-2 rounded-xl border text-xs cursor-pointer">Cancel</button>}
          </div>
        </form>
      </div>
      <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F9F9F9] border-b text-xs uppercase text-gray-500"><tr><th className="py-3 px-4">Name</th><th className="py-3 px-4">Slug</th><th className="py-3 px-4">Posts</th><th className="py-3 px-4 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-semibold text-[#294145]">{c.name}</td>
                <td className="py-3 px-4 font-mono text-xs text-gray-500">{c.slug}</td>
                <td className="py-3 px-4 text-xs">{c.posts_count || 0}</td>
                <td className="py-3 px-4 text-right space-x-1.5">
                  <button type="button" onClick={() => { setEditing(c); setForm({ name: c.name, description: c.description || '' }); }} className="px-2.5 py-1 rounded-lg bg-gray-100 text-xs cursor-pointer">Edit</button>
                  <button type="button" onClick={() => setDel(c)} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs cursor-pointer">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ConfirmDialog open={Boolean(del)} title="Delete Category" message={`Delete "${del?.name}"?`} onCancel={() => setDel(null)} onConfirm={async () => { await api.del(`/admin/categories/${del.id}`); toast.success('Category deleted'); setDel(null); load(); }} />
    </div>
  );
}

// ==================== 7. TESTIMONIALS ====================
export function TestimonialsAdminPage() {
  const [items, setItems] = useState([]);
  const [modal, setModal] = useState(null);
  const [del, setDel] = useState(null);
  const toast = useToast();

  const load = useCallback(async () => {
    const res = await api.get('/admin/testimonials');
    setItems(res.data || []);
  }, []);

  useEffect(() => {
    load().catch((e) => toast.error(e.message));
  }, [load, toast]);

  const empty = { client_name: '', designation: '', content: '', rating: 5, profile_media_id: null, profile_image_url: '', display_order: 0, status: 'published' };

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        client_name: modal.client_name,
        designation: modal.designation,
        content: modal.content,
        rating: Number(modal.rating || 5),
        profile_media_id: modal.profile_media_id || null,
        display_order: Number(modal.display_order || 0),
        status: modal.status,
      };
      if (modal.id) {
        await api.put(`/admin/testimonials/${modal.id}`, payload);
        toast.success('Testimonial updated');
      } else {
        await api.post('/admin/testimonials', payload);
        toast.success('Testimonial created');
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-end"><button type="button" onClick={() => setModal(empty)} className="climantra-btn !py-2.5 !px-4 !rounded-xl text-sm"><Plus className="w-4 h-4" /> Add Testimonial</button></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((it) => (
          <div key={it.id} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-3">
                  {it.profile_image_url && <img src={it.profile_image_url} alt={it.client_name} className="w-11 h-11 rounded-full object-cover" />}
                  <div>
                    <p className="font-heading text-lg text-[#294145]">{it.client_name}</p>
                    <p className="text-xs text-[#6EA343]">{it.designation}</p>
                  </div>
                </div>
                <StatusBadge status={it.status} />
              </div>
              <p className="text-xs text-gray-600 italic leading-relaxed">"{it.content}"</p>
            </div>
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
              <div className="flex gap-0.5">{Array.from({ length: it.rating || 5 }).map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-[#6EA343] text-[#6EA343]" />)}</div>
              <div className="space-x-2">
                <button type="button" onClick={() => setModal(it)} className="px-2.5 py-1 rounded-lg bg-gray-100 text-xs cursor-pointer">Edit</button>
                <button type="button" onClick={() => setDel(it)} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs cursor-pointer">Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-heading text-xl text-[#294145] mb-4">{modal.id ? 'Edit Testimonial' : 'Add Testimonial'}</h2>
            <form onSubmit={save} className="space-y-3">
              <div><label className="block text-xs font-semibold mb-1">Client / Expert Name *</label><input required value={modal.client_name} onChange={(e) => setModal({ ...modal, client_name: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Designation</label><input value={modal.designation} onChange={(e) => setModal({ ...modal, designation: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Testimonial Content *</label><textarea required rows={4} value={modal.content} onChange={(e) => setModal({ ...modal, content: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
              <MediaField label="Profile Picture" valueUrl={modal.profile_image_url} onPick={(m) => setModal({ ...modal, profile_media_id: m.id, profile_image_url: m.url })} />
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1">Rating (1–5)</label><input type="number" min={1} max={5} value={modal.rating} onChange={(e) => setModal({ ...modal, rating: Number(e.target.value) })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" /></div>
                <div><label className="block text-xs font-semibold mb-1">Status</label><select value={modal.status} onChange={(e) => setModal({ ...modal, status: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white"><option value="published">Published</option><option value="draft">Draft</option></select></div>
              </div>
              <div className="flex justify-end gap-2 pt-3"><button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border text-sm cursor-pointer">Cancel</button><button type="submit" className="climantra-btn !rounded-xl !py-2 text-sm">Save</button></div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(del)} title="Delete Testimonial" message={`Delete testimonial by "${del?.client_name}"?`} onCancel={() => setDel(null)} onConfirm={async () => { await api.del(`/admin/testimonials/${del.id}`); toast.success('Testimonial deleted'); setDel(null); load(); }} />
    </div>
  );
}
