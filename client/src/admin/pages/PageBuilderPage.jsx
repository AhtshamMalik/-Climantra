import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Monitor,
  Plus,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import api from '../../services/api';
import SectionRenderer, { SECTION_TYPES_META } from '../../components/sections/SectionRenderer';
import { ConfirmDialog, MediaField, useToast } from '../components/AdminUI';

function defaultConfigForType(type) {
  switch (type) {
    case 'hero_banner':
      return { variant: 'page_banner', backgroundImage: '/uploads/original/a-dandelion-in-the-grass-is-illuminated-by-a-ray-o-2022-01-12-05-19-52-utc-1.jpg', buttonLabel: 'Learn More', buttonUrl: '/contact' };
    case 'text_section':
      return { backgroundColor: '#FFFFFF', alignment: 'center', buttonLabel: '', buttonUrl: '' };
    case 'image_section':
      return { backgroundColor: '#FFFFFF', image: '/uploads/original/climantra-tree-1.webp', alt: 'Climantra' };
    case 'text_image':
      return { backgroundColor: '#FFFFFF', imagePosition: 'right', image: '/uploads/original/sadia-1.webp', buttonLabel: 'Get Started', buttonUrl: '/contact' };
    case 'about_section':
      return { backgroundColor: '#FFFFFF', primaryImage: '/uploads/original/sadia-1.webp', secondaryImage: '/uploads/original/climantra-tree-1.webp', ceoImage: '/uploads/original/sadia-ceo.webp', ceoName: 'Sadia Sarwar - CEO', hotlinePhone: '+92 306 8638133' };
    case 'vision_mission':
      return { backgroundColor: '#294145', textColor: '#FFFFFF', secondParagraph: 'Empowering businesses and communities with practical climate resilience.', image: '/uploads/original/sadia-mission.webp' };
    case 'services_grid':
      return { variant: 'cards', backgroundColor: '#F9F9F9', columns: 3, limit: 6 };
    case 'experts_grid':
      return { backgroundColor: '#FFFFFF', columns: 4, featuredOnly: false, limit: 8 };
    case 'volunteer_grid':
      return { backgroundColor: '#FFFFFF', columns: 4, featuredOnly: false, limit: 8 };
    case 'training_grid':
      return { backgroundColor: '#F9F9F9', columns: 3, limit: 6 };
    case 'blog_grid':
      return { backgroundColor: '#FFFFFF', columns: 3, limit: 6, showFilters: false };
    case 'testimonials':
      return { backgroundColor: '#FFFFFF', columns: 3, limit: 6 };
    case 'statistics':
      return { backgroundColor: '#101010', textColor: '#FFFFFF', stats: [{ value: 'ISO 14064', label: 'GHG Accounting & Carbon Management' }, { value: 'IFRS S1/S2', label: 'Sustainability Disclosures' }] };
    case 'image_gallery':
      return { backgroundColor: '#FFFFFF', columns: 3, images: [{ url: '/uploads/original/climantra-tree-1.webp', caption: 'Plantation Drive' }, { url: '/uploads/original/awareness.webp', caption: 'Awareness Session' }] };
    case 'video_section':
      return { backgroundColor: '#F4F9F0', videos: [{ title: 'Climantra Internship Program', embedUrl: 'https://www.youtube.com/embed/50s-aFTrpIU' }] };
    case 'cta':
      return { backgroundColor: '#F4F9F0', buttonLabel: 'Contact Us', buttonUrl: '/contact' };
    case 'contact_form':
      return { variant: 'split_dark_cta', ctaHeading: 'Let Us Build a Sustainable Future Together', sourcePage: 'custom' };
    case 'newsletter':
      return { backgroundColor: '#F4F9F0', buttonLabel: 'Subscribe' };
    case 'custom_html':
      return { backgroundColor: '#FFFFFF', html: '<p>Custom sanitized HTML block content.</p>' };
    default:
      return {};
  }
}

export default function PageBuilderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [pages, setPages] = useState([]);
  const [selectedPageId, setSelectedPageId] = useState(searchParams.get('pageId') || '');
  const [currentPage, setCurrentPage] = useState(null);
  const [sections, setSections] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [rawJson, setRawJson] = useState('{}');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [previewMode, setPreviewMode] = useState(false); // false | 'single' | 'full'
  const [previewIframeUrl, setPreviewIframeUrl] = useState('');
  const [viewport, setViewport] = useState('desktop'); // desktop | tablet | mobile
  const [dragIndex, setDragIndex] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api.get('/admin/pages').then((res) => {
      const list = res.data || [];
      setPages(list);
      if (!selectedPageId && list.length > 0) {
        setSelectedPageId(String(list[0].id));
      }
    });
  }, []);

  const loadPage = useCallback(async (pageId) => {
    if (!pageId) return;
    try {
      const res = await api.get(`/admin/pages/${pageId}`);
      setCurrentPage(res.data.page);
      const secs = res.data.sections || [];
      setSections(secs);
      if (secs.length > 0) {
        setActiveId((prev) => (secs.some((s) => s.id === prev) ? prev : secs[0].id));
      } else {
        setActiveId(null);
        setDraft(null);
      }
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  useEffect(() => {
    if (selectedPageId) {
      setSearchParams({ pageId: selectedPageId });
      loadPage(selectedPageId);
    }
  }, [selectedPageId, loadPage, setSearchParams]);

  useEffect(() => {
    const found = sections.find((s) => s.id === activeId);
    if (found) {
      setDraft({ ...found, config: { ...(found.config || {}) } });
      setRawJson(JSON.stringify(found.config || {}, null, 2));
    } else {
      setDraft(null);
    }
  }, [activeId, sections]);

  const handleAddSection = async (type, label) => {
    if (!selectedPageId) return;
    try {
      const res = await api.post(`/admin/pages/${selectedPageId}/sections`, {
        section_type: type,
        title: `New ${label}`,
        subtitle: 'Climantra Section',
        description: 'Edit this section text from the visual page builder inspector.',
        config: defaultConfigForType(type),
        is_visible: true,
      });
      toast.success(`Added ${label}`);
      setShowAddMenu(false);
      await loadPage(selectedPageId);
      setActiveId(res.data.id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveSection = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      let mergedConfig = draft.config || {};
      try {
        mergedConfig = JSON.parse(rawJson);
      } catch {
        toast.error('Invalid JSON in Advanced Config');
        setSaving(false);
        return;
      }
      await api.put(`/admin/sections/${draft.id}`, {
        title: draft.title,
        subtitle: draft.subtitle,
        description: draft.description,
        is_visible: draft.is_visible,
        config: mergedConfig,
      });
      toast.success('Section saved to SQLite database');
      await loadPage(selectedPageId);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateConfigField = (key, val) => {
    setDraft((prev) => {
      const nextCfg = { ...(prev.config || {}), [key]: val };
      setRawJson(JSON.stringify(nextCfg, null, 2));
      return { ...prev, config: nextCfg };
    });
  };

  const handleToggleVisible = async (sec) => {
    try {
      await api.put(`/admin/sections/${sec.id}`, { is_visible: !sec.is_visible });
      toast.success(`Section ${sec.is_visible ? 'hidden' : 'shown'}`);
      loadPage(selectedPageId);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDuplicate = async (sec) => {
    try {
      const res = await api.post(`/admin/sections/${sec.id}/duplicate`);
      toast.success('Section duplicated');
      await loadPage(selectedPageId);
      setActiveId(res.data.id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.del(`/admin/sections/${deleteTarget.id}`);
      toast.success('Section deleted');
      setDeleteTarget(null);
      loadPage(selectedPageId);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const persistOrder = async (nextList) => {
    setSections(nextList);
    try {
      await api.put(`/admin/pages/${selectedPageId}/sections/reorder`, {
        orderedIds: nextList.map((s) => s.id),
      });
      toast.success('Section order saved');
    } catch (err) {
      toast.error(err.message);
      loadPage(selectedPageId);
    }
  };

  const moveSection = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    persistOrder(copy);
  };

  const handleDrop = (dropIdx) => {
    if (dragIndex === null || dragIndex === dropIdx) return;
    const copy = [...sections];
    const [moved] = copy.splice(dragIndex, 1);
    copy.splice(dropIdx, 0, moved);
    setDragIndex(null);
    persistOrder(copy);
  };

  const openExternalPreview = async () => {
    if (!selectedPageId) return;
    try {
      const res = await api.post(`/admin/pages/${selectedPageId}/preview-token`);
      window.open(res.data.previewUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openFullPreview = async () => {
    setPreviewMode('full');
    if (!selectedPageId) return;
    try {
      const res = await api.post(`/admin/pages/${selectedPageId}/preview-token`);
      setPreviewIframeUrl(res.data.previewUrl);
    } catch {
      setPreviewIframeUrl('');
    }
  };

  const previewPixelWidth =
    viewport === 'mobile' ? '390px' : viewport === 'tablet' ? '768px' : '100%';

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold uppercase text-gray-500">Editing Page:</label>
          <select
            value={selectedPageId}
            onChange={(e) => setSelectedPageId(e.target.value)}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium bg-white min-w-[200px]"
          >
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.status})
              </option>
            ))}
          </select>
          {currentPage && (
            <button
              type="button"
              onClick={openExternalPreview}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium hover:border-[#6EA343] cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open Live Tab Preview
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-gray-200 p-1 bg-gray-50">
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${!previewMode ? 'bg-[#294145] text-white' : 'text-gray-600'}`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('single')}
              className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${previewMode === 'single' ? 'bg-[#6EA343] text-white' : 'text-gray-600'}`}
            >
              Preview Section
            </button>
            <button
              type="button"
              onClick={openFullPreview}
              className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${previewMode === 'full' ? 'bg-[#6EA343] text-white' : 'text-gray-600'}`}
            >
              Preview Full Page
            </button>
          </div>

          {previewMode && (
            <div className="inline-flex rounded-xl border border-gray-200 p-1 bg-gray-50">
              <button type="button" onClick={() => setViewport('desktop')} title="Desktop" className={`p-1.5 rounded-lg cursor-pointer ${viewport === 'desktop' ? 'bg-[#294145] text-white' : 'text-gray-600'}`}><Monitor className="w-4 h-4" /></button>
              <button type="button" onClick={() => setViewport('tablet')} title="Tablet 768px" className={`p-1.5 rounded-lg cursor-pointer ${viewport === 'tablet' ? 'bg-[#294145] text-white' : 'text-gray-600'}`}><Tablet className="w-4 h-4" /></button>
              <button type="button" onClick={() => setViewport('mobile')} title="Mobile 390px" className={`p-1.5 rounded-lg cursor-pointer ${viewport === 'mobile' ? 'bg-[#294145] text-white' : 'text-gray-600'}`}><Smartphone className="w-4 h-4" /></button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowAddMenu((v) => !v)}
            className="climantra-btn !py-2 !px-4 !rounded-xl text-xs"
          >
            <Plus className="w-4 h-4" /> Add Section
          </button>
        </div>
      </div>

      {/* Add Section 19-Block Palette */}
      {showAddMenu && (
        <div className="bg-white rounded-2xl p-5 border-2 border-[#6EA343] shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading text-lg text-[#294145]">Add Section Block (19 Reusable Types)</h3>
            <button type="button" onClick={() => setShowAddMenu(false)} className="text-xs text-gray-500 hover:text-black cursor-pointer">
              Close
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {SECTION_TYPES_META.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => handleAddSection(item.type, item.label)}
                className="p-3 rounded-xl border border-gray-200 hover:border-[#6EA343] hover:bg-[#F4F9F0] text-left transition-all cursor-pointer"
              >
                <p className="text-xs font-semibold text-[#294145]">{item.label}</p>
                <p className="text-[10px] text-[#6EA343] mt-0.5">{item.category}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Live Preview Canvas */}
      {previewMode ? (
        <div className="bg-gray-200 rounded-2xl p-4 sm:p-6 overflow-x-auto">
          <div
            style={{ width: previewPixelWidth, maxWidth: '100%' }}
            className="mx-auto bg-white shadow-2xl rounded-2xl overflow-hidden transition-all duration-300"
          >
            {previewMode === 'full' && previewIframeUrl ? (
              <iframe
                key={`${previewIframeUrl}-${viewport}`}
                src={previewIframeUrl}
                title="Live Responsive Page Preview"
                className="w-full h-[78vh] border-0 bg-white"
              />
            ) : previewMode === 'single' && draft ? (
              <SectionRenderer section={{ ...draft, config: (() => { try { return JSON.parse(rawJson); } catch { return draft.config; } })() }} />
            ) : (
              sections
                .filter((s) => s.is_visible)
                .map((s) => <SectionRenderer key={s.id} section={s.id === draft?.id ? { ...draft, config: (() => { try { return JSON.parse(rawJson); } catch { return draft.config; } })() } : s} />)
            )}
          </div>
        </div>
      ) : (
        /* Split Builder: Left Section List (Drag & Drop) + Right Property Inspector */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Ordered Section List */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-2 max-h-[76vh] overflow-y-auto">
            <p className="text-xs font-semibold uppercase text-gray-500 px-1 mb-2">
              Page Sections ({sections.length}) — Drag to Reorder
            </p>
            {sections.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-8">No sections yet. Click "Add Section" above.</p>
            ) : (
              sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(idx)}
                  onClick={() => setActiveId(sec.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                    activeId === sec.id
                      ? 'border-[#6EA343] bg-[#F4F9F0]'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  } ${!sec.is_visible ? 'opacity-55' : ''}`}
                >
                  <GripVertical className="w-4 h-4 text-gray-400 shrink-0 cursor-grab" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#294145] truncate">
                      {idx + 1}. {sec.title || sec.section_type}
                    </p>
                    <p className="text-[10px] font-mono text-[#6EA343]">{sec.section_type}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => moveSection(idx, -1)} disabled={idx === 0} className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 cursor-pointer" title="Move Up"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => moveSection(idx, 1)} disabled={idx === sections.length - 1} className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 cursor-pointer" title="Move Down"><ArrowDown className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => handleToggleVisible(sec)} className="p-1 rounded hover:bg-gray-200 cursor-pointer" title={sec.is_visible ? 'Hide Section' : 'Show Section'}>
                      {sec.is_visible ? <Eye className="w-3.5 h-3.5 text-[#6EA343]" /> : <EyeOff className="w-3.5 h-3.5 text-gray-400" />}
                    </button>
                    <button type="button" onClick={() => handleDuplicate(sec)} className="p-1 rounded hover:bg-gray-200 cursor-pointer" title="Duplicate"><Copy className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => setDeleteTarget(sec)} className="p-1 rounded hover:bg-red-100 text-red-600 cursor-pointer" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Right Property Inspector */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm max-h-[76vh] overflow-y-auto">
            {!draft ? (
              <p className="text-sm text-gray-400 text-center py-16">Select a section on the left to edit its properties.</p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-gray-100">
                  <div>
                    <p className="text-xs font-mono text-[#6EA343] uppercase">{draft.section_type}</p>
                    <h3 className="font-heading text-xl text-[#294145]">Edit Section Properties</h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveSection}
                    disabled={saving}
                    className="climantra-btn !py-2 !px-4 !rounded-xl text-xs"
                  >
                    <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Section'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Section Title / Heading</label>
                    <input
                      value={draft.title || ''}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Subtitle / Eyebrow</label>
                    <input
                      value={draft.subtitle || ''}
                      onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Description / Paragraph</label>
                  <textarea
                    rows={3}
                    value={draft.description || ''}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="min-w-0">
                    <label className="block text-xs font-semibold mb-1">Background Color</label>
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="color"
                        value={draft.config?.backgroundColor || '#FFFFFF'}
                        onChange={(e) => updateConfigField('backgroundColor', e.target.value)}
                        className="w-9 h-9 rounded border border-gray-200 shrink-0 cursor-pointer"
                      />
                      <input
                        value={draft.config?.backgroundColor || '#FFFFFF'}
                        onChange={(e) => updateConfigField('backgroundColor', e.target.value)}
                        className="min-w-0 w-full rounded-xl border border-gray-200 px-2.5 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Button Label</label>
                    <input
                      value={draft.config?.buttonLabel || ''}
                      onChange={(e) => updateConfigField('buttonLabel', e.target.value)}
                      placeholder="e.g. Learn More"
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Button URL</label>
                    <input
                      value={draft.config?.buttonUrl || ''}
                      onChange={(e) => updateConfigField('buttonUrl', e.target.value)}
                      placeholder="/services or https://..."
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <MediaField
                    label="Primary / Background Image"
                    valueUrl={draft.config?.backgroundImage || draft.config?.image || draft.config?.primaryImage || ''}
                    onPick={(m) => {
                      const targetKey = draft.config?.backgroundImage !== undefined
                        ? 'backgroundImage'
                        : draft.config?.primaryImage !== undefined
                        ? 'primaryImage'
                        : 'image';
                      updateConfigField(targetKey, m.url);
                      updateConfigField('mediaId', m.id);
                    }}
                  />
                  <div className="flex flex-col justify-between">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Columns / Limit</label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min={1}
                          max={4}
                          value={draft.config?.columns || 3}
                          onChange={(e) => updateConfigField('columns', Number(e.target.value))}
                          className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
                          placeholder="Cols"
                        />
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={draft.config?.limit || 6}
                          onChange={(e) => updateConfigField('limit', Number(e.target.value))}
                          className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
                          placeholder="Limit"
                        />
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#294145] mt-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(draft.is_visible)}
                        onChange={(e) => setDraft({ ...draft, is_visible: e.target.checked })}
                        className="accent-[#6EA343]"
                      />
                      Visible on Public Website
                    </label>
                  </div>
                </div>

                {draft.section_type === 'custom_html' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Custom HTML (Sanitized Automatically)</label>
                    <textarea
                      rows={5}
                      value={draft.config?.html || ''}
                      onChange={(e) => updateConfigField('html', e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1">Advanced Section JSON Configuration</label>
                  <textarea
                    rows={8}
                    value={rawJson}
                    onChange={(e) => setRawJson(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs font-mono bg-[#F9F9F9]"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Section"
        message={`Remove section "${deleteTarget?.title || deleteTarget?.section_type}" from this page?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
