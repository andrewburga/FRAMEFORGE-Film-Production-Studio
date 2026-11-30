import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Users,
  Phone,
  Clapperboard,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { CREW_CATEGORIES, AVAILABILITY_STATUSES } from '../data/constants';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';

const EMPTY_MEMBER = {
  name: '',
  characterName: '',
  category: CREW_CATEGORIES[0],
  role: '',
  contact: '',
  notes: '',
  availability: 'Available',
  assignedScenes: [],
};

export default function CastCrew() {
  const {
    activeProject,
    projectCrew,
    projectScenes,
    addCrewMember,
    updateCrewMember,
    deleteCrewMember,
  } = useStudio();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [availFilter, setAvailFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_MEMBER);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projectCrew.filter((m) => {
      if (catFilter !== 'All' && m.category !== catFilter) return false;
      if (availFilter !== 'All' && m.availability !== availFilter) return false;
      if (q && !`${m.name} ${m.role} ${m.category} ${m.contact} ${m.notes}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [projectCrew, search, catFilter, availFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_MEMBER);
    setModalOpen(true);
  };

  const openEdit = (m) => {
    setEditingId(m.id);
    setForm({
      name: m.name,
      characterName: m.characterName || '',
      category: m.category,
      role: m.role,
      contact: m.contact || '',
      notes: m.notes || '',
      availability: m.availability || 'Available',
      assignedScenes: m.assignedScenes || [],
    });
    setModalOpen(true);
  };

  const toggleScene = (sid) => {
    setForm((prev) => ({
      ...prev,
      assignedScenes: prev.assignedScenes.includes(sid)
        ? prev.assignedScenes.filter((id) => id !== sid)
        : [...prev.assignedScenes, sid],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.role.trim()) return;
    if (editingId) {
      updateCrewMember(editingId, form);
    } else {
      addCrewMember(form);
    }
    setModalOpen(false);
  };

  if (!activeProject) {
    return <EmptyState icon={Users} title="No Active Production" description="Create or select a production first." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Cast &amp; Crew Management</h2>
          <p className="page-subtitle">
            Department directory, availability tracking, and scene assignments for {activeProject.title}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} /> Add Member
        </button>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Search size={15} />
          <input
            type="text"
            className="input"
            placeholder="Search by name, role, department, or contact..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="select" style={{ width: 190 }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All Departments</option>
          {CREW_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="select" style={{ width: 155 }} value={availFilter} onChange={(e) => setAvailFilter(e.target.value)}>
          <option value="All">All Availability</option>
          {AVAILABILITY_STATUSES.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Cast or Crew Members Found"
          description="Add actors and department crew to link them to breakdown scenes and daily call sheets."
          actionLabel="Add Member"
          onAction={openCreate}
        />
      ) : (
        <div className="grid-auto">
          {filtered.map((m) => (
            <div key={m.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15.5, fontWeight: 600 }}>{m.name}</h3>
                  <div style={{ fontSize: 12.5, color: 'var(--accent-amber)', marginTop: 2 }}>{m.role}</div>
                </div>
                <Badge status={m.availability} />
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span className="badge badge-neutral">{m.category}</span>
                {m.characterName && <span className="badge badge-amber">Char: {m.characterName}</span>}
              </div>

              <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Phone size={12} color="var(--text-muted)" />
                <span>{m.contact || 'No contact listed'}</span>
              </div>

              {m.notes && (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.45 }}>{m.notes}</p>
              )}

              <div>
                <div style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Clapperboard size={11} /> ASSIGNED SCENES ({(m.assignedScenes || []).length})
                </div>
                <div className="tag-list">
                  {(m.assignedScenes || []).length === 0 ? (
                    <span className="tag">None assigned</span>
                  ) : (
                    m.assignedScenes.slice(0, 8).map((sid) => {
                      const sc = projectScenes.find((s) => s.id === sid);
                      return sc ? (
                        <span key={sid} className="tag">SC {sc.sceneNumber}</span>
                      ) : null;
                    })
                  )}
                  {(m.assignedScenes || []).length > 8 && (
                    <span className="tag">+{m.assignedScenes.length - 8} more</span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
                <select
                  className="select"
                  style={{ padding: '4px 8px', fontSize: 12, width: 130 }}
                  value={m.availability}
                  onChange={(e) => updateCrewMember(m.id, { availability: e.target.value })}
                >
                  {AVAILABILITY_STATUSES.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button type="button" className="btn-icon" onClick={() => openEdit(m)} title="Edit member">
                    <Edit3 size={14} />
                  </button>
                  <button type="button" className="btn-icon" onClick={() => setDeleteTarget(m)} title="Remove member">
                    <Trash2 size={14} color="#df5a55" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Cast / Crew Member' : 'Add Cast / Crew Member'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-field">
            <label className="form-label">Full Name *</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Jordan Reyes" />
          </div>
          <div className="form-field">
            <label className="form-label">Department / Category</label>
            <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CREW_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Role / Title *</label>
            <input className="input" required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="e.g. Gaffer / Lead Actor" />
          </div>
          <div className="form-field">
            <label className="form-label">Availability Status</label>
            <select className="select" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
              {AVAILABILITY_STATUSES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          {form.category === 'Actors' && (
            <div className="form-field full">
              <label className="form-label">Character Name (links to Script Breakdown)</label>
              <input className="input" value={form.characterName} onChange={(e) => setForm({ ...form, characterName: e.target.value })} placeholder="e.g. Detective Cross" />
            </div>
          )}
          <div className="form-field full">
            <label className="form-label">Contact Information (Email &amp; Phone)</label>
            <input className="input" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder="name@studio.example • +1 (555) 000-0000" />
          </div>
          <div className="form-field full">
            <label className="form-label">Production Notes</label>
            <textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Gear notes, dietary requirements, union/permit status..." />
          </div>
          <div className="form-field full">
            <label className="form-label">Assigned Scenes</label>
            <div className="tag-list" style={{ maxHeight: 110, overflowY: 'auto', padding: 8, background: 'var(--bg-input)', borderRadius: 8, border: '1px solid var(--border-default)' }}>
              {projectScenes.length === 0 ? (
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No scenes in project yet.</span>
              ) : (
                projectScenes.map((sc) => {
                  const selected = form.assignedScenes.includes(sc.id);
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      className={`badge ${selected ? 'badge-amber' : 'badge-neutral'}`}
                      onClick={() => toggleScene(sc.id)}
                    >
                      {selected ? '✓ ' : '+ '}SC {sc.sceneNumber}
                    </button>
                  );
                })
              )}
            </div>
          </div>
          <div className="form-field full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingId ? 'Save Changes' : 'Add Member'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteCrewMember(deleteTarget.id)}
        title={`Remove "${deleteTarget?.name}"?`}
        message="This removes the member from the Cast & Crew directory and any linked call sheets."
        confirmLabel="Remove Member"
      />
    </div>
  );
}
