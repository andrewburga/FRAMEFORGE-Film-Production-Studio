import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  FolderOpen,
  Upload,
  HardDrive,
  FileText,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { ASSET_CATEGORIES } from '../data/constants';
import { compressImageFile } from '../utils/storage';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';

const EMPTY_ASSET = {
  name: '',
  category: ASSET_CATEGORIES[0],
  description: '',
  status: 'Ready',
  imageData: '',
};

export default function AssetLibrary() {
  const {
    activeProject,
    projectAssets,
    storageStats,
    addAsset,
    updateAsset,
    deleteAsset,
    notify,
  } = useStudio();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_ASSET);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projectAssets.filter((a) => {
      if (catFilter !== 'All' && a.category !== catFilter) return false;
      if (q && !`${a.name} ${a.category} ${a.description} ${a.status}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [projectAssets, search, catFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_ASSET);
    setModalOpen(true);
  };

  const openEdit = (asset) => {
    setEditingId(asset.id);
    setForm({
      name: asset.name,
      category: asset.category,
      description: asset.description || '',
      status: asset.status || 'Ready',
      imageData: asset.imageData || '',
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 640, 0.72);
      setForm((prev) => ({ ...prev, imageData: dataUrl }));
      notify('Image compressed & attached for LocalStorage.', 'success');
    } catch (err) {
      notify(err.message, 'danger');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editingId) {
      updateAsset(editingId, form);
    } else {
      addAsset(form);
    }
    setModalOpen(false);
  };

  if (!activeProject) {
    return <EmptyState icon={FolderOpen} title="No Active Production" description="Select a production first." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Production Asset Library</h2>
          <p className="page-subtitle">Props, costumes, locations, lookbooks, equipment, and permits for {activeProject.title}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} /> Add Asset
        </button>
      </div>

      {/* Browser Storage Notice */}
      <div
        className="card"
        style={{
          padding: '12px 16px',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: 'var(--text-secondary)' }}>
          <HardDrive size={16} color="var(--accent-amber)" />
          <span>
            <strong>Local Browser Storage:</strong> Uploaded images are automatically compressed (max 640px JPEG) to stay within the ~{storageStats.limitMB} MB browser LocalStorage limit.
          </span>
        </div>
        <div style={{ minWidth: 190 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11, marginBottom: 4 }}>
            <span>Used: {storageStats.usedKB} KB</span>
            <span>{storageStats.pct}%</span>
          </div>
          <div className="progress-track">
            <div className={`progress-fill ${storageStats.pct > 80 ? 'danger' : ''}`} style={{ width: `${Math.max(3, storageStats.pct)}%` }} />
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Search size={15} />
          <input
            type="text"
            className="input"
            placeholder="Search props, costumes, locations, equipment, permits..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`badge ${catFilter === 'All' ? 'badge-amber' : 'badge-neutral'}`}
            onClick={() => setCatFilter('All')}
          >
            All ({projectAssets.length})
          </button>
          {ASSET_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`badge ${catFilter === cat ? 'badge-amber' : 'badge-neutral'}`}
              onClick={() => setCatFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No Production Assets Found"
          description="Upload reference imagery, hero props, costume doubles, or production permits."
          actionLabel="Add Asset"
          onAction={openCreate}
        />
      ) : (
        <div className="grid-auto">
          {filtered.map((asset) => (
            <div key={asset.id} className="card card-hover" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div style={{ height: 145, background: '#111116', borderBottom: '1px solid var(--border-subtle)', position: 'relative' }}>
                {asset.imageData ? (
                  <img src={asset.imageData} alt={asset.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                ) : (
                  <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: 6 }}>
                    <FileText size={26} color="var(--accent-amber)" />
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{asset.category}</span>
                  </div>
                )}
                <div style={{ position: 'absolute', top: 10, left: 10 }}>
                  <span className="badge badge-neutral" style={{ background: 'rgba(14,14,18,0.85)' }}>{asset.category}</span>
                </div>
              </div>

              <div style={{ padding: 15, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 600 }}>{asset.name}</h3>
                  <Badge status={asset.status} />
                </div>
                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{asset.description}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>Added {asset.createdAt}</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button type="button" className="btn-icon" onClick={() => openEdit(asset)} title="Edit asset">
                      <Edit3 size={14} />
                    </button>
                    <button type="button" className="btn-icon" onClick={() => setDeleteTarget(asset)} title="Delete asset">
                      <Trash2 size={14} color="#df5a55" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Production Asset' : 'Add Production Asset'}>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field full">
            <label className="form-label">Asset Name *</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Vintage 1978 Police Sedan" />
          </div>
          <div className="form-field">
            <label className="form-label">Category</label>
            <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {ASSET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Status</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="Ready">Ready</option>
              <option value="On Set">On Set</option>
              <option value="Approved">Approved</option>
              <option value="Checked Out">Checked Out</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label">Description &amp; Notes</label>
            <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Continuity notes, rental house, permit reference..." />
          </div>
          <div className="form-field full">
            <label className="form-label">Image Attachment (Optional, auto-compressed)</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Choose Image
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
              </label>
              {form.imageData && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, imageData: '' })}>
                  Remove Image
                </button>
              )}
            </div>
          </div>
          <div className="form-field full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingId ? 'Save Asset' : 'Add Asset'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteAsset(deleteTarget.id)}
        title={`Delete "${deleteTarget?.name}"?`}
        message="This asset record will be removed from the production library."
        confirmLabel="Delete Asset"
      />
    </div>
  );
}
