import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Camera,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { SHOT_TYPES, CAMERA_MOVEMENTS, SHOT_STATUSES } from '../data/constants';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';

const EMPTY_SHOT = {
  shotNumber: '',
  sceneId: '',
  shotType: SHOT_TYPES[1],
  cameraMovement: CAMERA_MOVEMENTS[0],
  cameraPosition: '',
  lensNotes: '',
  description: '',
  estimatedDuration: '12s',
  status: 'Planned',
};

export default function ShotPlanner() {
  const {
    activeProject,
    projectShots,
    projectScenes,
    addShot,
    updateShot,
    deleteShot,
    reorderShot,
  } = useStudio();

  const [search, setSearch] = useState('');
  const [sceneFilter, setSceneFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_SHOT);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projectShots.filter((sh) => {
      if (sceneFilter !== 'All' && sh.sceneId !== sceneFilter) return false;
      if (typeFilter !== 'All' && sh.shotType !== typeFilter) return false;
      if (statusFilter !== 'All' && sh.status !== statusFilter) return false;
      if (q && !`${sh.shotNumber} ${sh.shotType} ${sh.cameraMovement} ${sh.lensNotes} ${sh.description} ${sh.cameraPosition}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [projectShots, search, sceneFilter, typeFilter, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_SHOT,
      shotNumber: `${projectShots.length + 1}A`,
      sceneId: projectScenes[0]?.id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (sh) => {
    setEditingId(sh.id);
    setForm({
      shotNumber: sh.shotNumber,
      sceneId: sh.sceneId || '',
      shotType: sh.shotType,
      cameraMovement: sh.cameraMovement,
      cameraPosition: sh.cameraPosition || '',
      lensNotes: sh.lensNotes || '',
      description: sh.description || '',
      estimatedDuration: sh.estimatedDuration || '',
      status: sh.status || 'Planned',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.shotNumber.trim()) return;
    if (editingId) {
      updateShot(editingId, form);
    } else {
      addShot(form);
    }
    setModalOpen(false);
  };

  if (!activeProject) {
    return <EmptyState icon={Camera} title="No Active Production" description="Create or select a project first." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Shot Planning Studio</h2>
          <p className="page-subtitle">Camera list, lens notes, movements, and shooting status for {activeProject.title}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} /> Add Shot
        </button>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Search size={15} />
          <input
            type="text"
            className="input"
            placeholder="Search shot #, lens, camera position, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="select" style={{ width: 190 }} value={sceneFilter} onChange={(e) => setSceneFilter(e.target.value)}>
          <option value="All">All Scenes</option>
          {projectScenes.map((s) => (
            <option key={s.id} value={s.id}>Scene {s.sceneNumber}: {s.title}</option>
          ))}
        </select>
        <select className="select" style={{ width: 190 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="All">All Shot Types</option>
          {SHOT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="select" style={{ width: 145 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {SHOT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Camera}
          title="No Camera Shots Listed"
          description="Add camera setups linked to your breakdown scenes to build your shooting shot list."
          actionLabel="Add First Shot"
          onAction={openCreate}
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Shot #</th>
                <th>Scene</th>
                <th>Shot Type &amp; Movement</th>
                <th>Lens &amp; Position</th>
                <th>Description</th>
                <th>Dur.</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((sh, idx) => {
                const sc = projectScenes.find((s) => s.id === sh.sceneId);
                return (
                  <tr key={sh.id}>
                    <td>
                      <div style={{ display: 'flex', gap: 2 }}>
                        <button type="button" className="btn-icon" disabled={idx === 0} onClick={() => reorderShot(sh.id, 'up')} title="Move up">
                          <ArrowUp size={13} />
                        </button>
                        <button type="button" className="btn-icon" disabled={idx === filtered.length - 1} onClick={() => reorderShot(sh.id, 'down')} title="Move down">
                          <ArrowDown size={13} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-amber">{sh.shotNumber}</span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {sc ? (
                        <div>
                          <div style={{ fontWeight: 600 }}>SC {sc.sceneNumber}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{sc.title}</div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Unlinked</span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{sh.shotType}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--accent-amber)', fontFamily: 'var(--font-mono)' }}>{sh.cameraMovement}</div>
                    </td>
                    <td>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{sh.lensNotes || '—'}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{sh.cameraPosition || '—'}</div>
                    </td>
                    <td style={{ maxWidth: 260, color: 'var(--text-secondary)', fontSize: 12.5 }}>{sh.description}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>{sh.estimatedDuration || '—'}</td>
                    <td>
                      <select
                        className="select"
                        style={{ padding: '4px 7px', fontSize: 12, width: 120 }}
                        value={sh.status}
                        onChange={(e) => updateShot(sh.id, { status: e.target.value })}
                      >
                        {SHOT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button type="button" className="btn-icon" onClick={() => openEdit(sh)} title="Edit shot">
                          <Edit3 size={14} />
                        </button>
                        <button type="button" className="btn-icon" onClick={() => setDeleteTarget(sh)} title="Delete shot">
                          <Trash2 size={14} color="#df5a55" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? `Edit Shot ${form.shotNumber}` : 'Add Camera Shot'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field">
            <label className="form-label">Shot Number *</label>
            <input className="input" required value={form.shotNumber} onChange={(e) => setForm({ ...form, shotNumber: e.target.value })} placeholder="e.g. 7B" />
          </div>
          <div className="form-field">
            <label className="form-label">Associated Scene</label>
            <select className="select" value={form.sceneId} onChange={(e) => setForm({ ...form, sceneId: e.target.value })}>
              <option value="">Unlinked</option>
              {projectScenes.map((s) => (
                <option key={s.id} value={s.id}>Scene {s.sceneNumber}: {s.title}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Shot Type</label>
            <select className="select" value={form.shotType} onChange={(e) => setForm({ ...form, shotType: e.target.value })}>
              {SHOT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Camera Movement</label>
            <select className="select" value={form.cameraMovement} onChange={(e) => setForm({ ...form, cameraMovement: e.target.value })}>
              {CAMERA_MOVEMENTS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Camera Position / Rig</label>
            <input className="input" value={form.cameraPosition} onChange={(e) => setForm({ ...form, cameraPosition: e.target.value })} placeholder="e.g. Steadicam low mode on track" />
          </div>
          <div className="form-field">
            <label className="form-label">Lens Notes</label>
            <input className="input" value={form.lensNotes} onChange={(e) => setForm({ ...form, lensNotes: e.target.value })} placeholder="e.g. 50mm Anamorphic T2.0" />
          </div>
          <div className="form-field">
            <label className="form-label">Estimated Duration</label>
            <input className="input" value={form.estimatedDuration} onChange={(e) => setForm({ ...form, estimatedDuration: e.target.value })} placeholder="e.g. 15s" />
          </div>
          <div className="form-field">
            <label className="form-label">Shooting Status</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {SHOT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label">Shot Description</label>
            <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Action, framing, focus pull notes..." />
          </div>
          <div className="form-field full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingId ? 'Save Shot' : 'Add Shot'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteShot(deleteTarget.id)}
        title={`Delete Shot ${deleteTarget?.shotNumber}?`}
        message="This camera setup will be removed from the shot list."
        confirmLabel="Delete Shot"
      />
    </div>
  );
}
